"""AirSense AI conversational endpoint and admin LLM key configuration."""

import logging
import os
import re
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models.entities import MonitoringStation, Neighbourhood, PollutantReading, User
from app.schemas.schemas import ChatRequest, ChatResponse
from app.services.conversational_ai import generate_llm_response, process_airsense_query
from app.services.external_data import fetch_realtime_weather
from app.services.ml_forecasting import forecast_engine
from app.services.source_attribution import compute_source_attribution
from app.utils.db_helpers import get_city_or_default
from app.utils.security import require_role

router = APIRouter(prefix="/chat", tags=["AirSense AI Conversational Analyst"])
logger = logging.getLogger(__name__)

PROVIDER_ENV_MAP = {
    "gemini": ("GEMINI_API_KEY", "GEMINI_API_KEY"),
    "openai": ("OPENAI_API_KEY", "OPENAI_API_KEY"),
    "groq": ("GROQ_API_KEY", "GROQ_API_KEY"),
}
SAFE_KEY_PATTERN = re.compile(r"^[A-Za-z0-9_\-\.]{10,256}$")


class SaveKeyRequest(BaseModel):
    provider: str = Field(default="gemini", pattern="^(gemini|openai|groq)$")
    api_key: str = Field(..., min_length=10, max_length=256)


@router.get("/status")
def get_llm_status():
    """Report active LLM provider status and configured integrations."""
    has_gemini = bool(settings.GEMINI_API_KEY)
    has_openai = bool(settings.OPENAI_API_KEY)
    has_groq = bool(settings.GROQ_API_KEY)
    active_provider = (
        "Google Gemini (gemini-2.0-flash)" if has_gemini
        else ("OpenAI (gpt-4o-mini)" if has_openai
              else ("Groq LLaMA-3.3-70B" if has_groq else "Autonomous RAG Neural Engine"))
    )
    return {
        "active_provider": active_provider,
        "has_external_key": has_gemini or has_openai or has_groq,
        "providers": {"gemini": has_gemini, "openai": has_openai, "groq": has_groq},
    }


@router.post("/save-key")
def save_api_key(
    req: SaveKeyRequest,
    _admin: User = Depends(require_role(["admin"])),
):
    """Validate and persist a server-wide LLM API key (admin-only)."""
    key = req.api_key.strip()
    provider = req.provider.lower().strip()
    if provider not in PROVIDER_ENV_MAP:
        raise HTTPException(status_code=400, detail="Unsupported LLM provider")
    if not SAFE_KEY_PATTERN.match(key):
        raise HTTPException(status_code=400, detail="API key contains invalid characters or length")

    attr_name, env_var = PROVIDER_ENV_MAP[provider]
    setattr(settings, attr_name, key)

    env_path = ".env"
    if os.path.exists(env_path):
        try:
            with open(env_path, "r", encoding="utf-8") as f:
                lines = f.read().splitlines()
            updated = False
            new_lines = []
            for line in lines:
                if line.startswith(f"{env_var}="):
                    new_lines.append(f'{env_var}="{key}"')
                    updated = True
                else:
                    new_lines.append(line)
            if not updated:
                new_lines.append(f'{env_var}="{key}"')
            with open(env_path, "w", encoding="utf-8") as f:
                f.write("\n".join(new_lines) + "\n")
        except OSError as exc:
            logger.warning("Could not persist %s to .env: %s", env_var, exc)

    return {
        "message": f"Successfully configured {provider.upper()} API key! Live LLM synthesis active.",
        "provider": provider,
        "status": "ACTIVE",
    }


@router.post("", response_model=ChatResponse)
async def chat_with_airsense(req: ChatRequest, db: Session = Depends(get_db)):
    """Answer user air quality questions using external LLM or local environmental RAG."""
    city_obj = get_city_or_default(db, req.city_name)
    weather = await fetch_realtime_weather(city_obj.latitude, city_obj.longitude)

    latest = (
        db.query(PollutantReading)
        .join(MonitoringStation)
        .filter(MonitoringStation.city_id == city_obj.id)
        .order_by(PollutantReading.timestamp.desc())
        .first()
    )
    current_aqi = latest.aqi if latest else 112.0
    current_pm25 = latest.pm25 if latest else 64.0
    dominant_pollutant = latest.dominant_pollutant if latest else "PM2.5"

    neighbourhoods = [
        {"name": n.name, "current_aqi": n.current_aqi, "green_cover_pct": n.green_cover_pct}
        for n in db.query(Neighbourhood).filter(Neighbourhood.city_id == city_obj.id).all()
    ]
    forecast = forecast_engine.generate_forecasts(current_pm25, weather, city_obj.name)
    sources = compute_source_attribution(
        current_pm25, 110.0, 32.0, 14.0, 1.2,
        weather.get("wind_speed", 9.0),
        weather.get("wind_direction", 140.0),
        city_obj.name,
    )

    f_items = forecast.get("forecasts", [])
    forecast_6h = f_items[0]["predicted_aqi"] if f_items else "N/A"
    forecast_24h = f_items[2]["predicted_aqi"] if len(f_items) > 2 else "N/A"
    context_str = (
        f"City: {city_obj.name} ({city_obj.latitude}, {city_obj.longitude}) | "
        f"AQI: {current_aqi}, PM2.5: {current_pm25} ug/m3, Dominant: {dominant_pollutant}\n"
        f"Weather: {weather.get('temperature')}C, {weather.get('relative_humidity')}% RH, "
        f"Wind {weather.get('wind_speed')} km/h ({weather.get('wind_direction')} deg)\n"
        f"Sources: {sources.get('dominant_source')} (Traffic {sources.get('traffic_pct')}%, Dust {sources.get('road_dust_pct')}%)\n"
        f"Forecast: +6h {forecast_6h}, +24h {forecast_24h}"
    )

    history_dicts = [{"role": m.role, "content": m.content} for m in (req.conversation_history or [])]
    llm_result = await generate_llm_response(
        prompt=req.query, context=context_str, history=history_dicts,
        api_key=req.api_key, provider=req.provider or "auto",
    )
    if llm_result and llm_result.get("response"):
        return ChatResponse(
            response=llm_result["response"],
            data_sources=llm_result.get("data_sources", ["Generative LLM Layer"]),
            timestamp=datetime.utcnow(),
            suggested_followups=[
                f"How will {city_obj.name}'s AQI change tomorrow?",
                "What are the best precautions for outdoor exercise?",
                "Which air purifier filter type works best for PM2.5?",
            ],
        )

    rag_result = process_airsense_query(
        query=req.query, city_name=city_obj.name, current_aqi=current_aqi,
        current_pm25=current_pm25, dominant_pollutant=dominant_pollutant,
        weather=weather, neighbourhoods=neighbourhoods, forecast=forecast, sources=sources,
    )
    return ChatResponse(
        response=rag_result["response"],
        data_sources=rag_result.get("data_sources", ["UrbanAir AI Knowledge Core"]),
        timestamp=rag_result.get("timestamp", datetime.utcnow()),
        suggested_followups=rag_result.get("suggested_followups", []),
        chart_data=rag_result.get("chart_data"),
    )
