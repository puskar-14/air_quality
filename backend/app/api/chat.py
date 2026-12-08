from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session
import os
import re
from datetime import datetime
from app.database import get_db
from app.models.entities import City, MonitoringStation, PollutantReading, Neighbourhood
from app.schemas.schemas import ChatRequest, ChatResponse
from app.services.external_data import fetch_realtime_weather
from app.services.ml_forecasting import forecast_engine
from app.services.source_attribution import compute_source_attribution
from app.services.conversational_ai import process_airsense_query, generate_llm_response
from app.config import settings

router = APIRouter(prefix="/chat", tags=["AirSense AI Conversational Analyst"])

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
    """Report active LLM status and available integrations."""
    has_gemini = bool(settings.GEMINI_API_KEY)
    has_openai = bool(settings.OPENAI_API_KEY)
    has_groq = bool(settings.GROQ_API_KEY)
    
    active_provider = "Autonomous RAG Neural Engine"
    if has_gemini:
        active_provider = "Google Gemini (gemini-2.0-flash)"
    elif has_openai:
        active_provider = "OpenAI (gpt-4o-mini)"
    elif has_groq:
        active_provider = "Groq LLaMA-3.3-70B"
        
    return {
        "active_provider": active_provider,
        "has_external_key": has_gemini or has_openai or has_groq,
        "providers": {
            "gemini": has_gemini,
            "openai": has_openai,
            "groq": has_groq
        }
    }

@router.post("/save-key")
def save_api_key(req: SaveKeyRequest):
    """Validate and save user-provided LLM API key safely to runtime settings and .env."""
    key = req.api_key.strip()
    provider = req.provider.lower().strip()
    if provider not in PROVIDER_ENV_MAP:
        raise HTTPException(status_code=400, detail="Unsupported LLM provider")
    if not SAFE_KEY_PATTERN.match(key):
        raise HTTPException(status_code=400, detail="API key contains invalid characters or length")

    attr_name, env_var = PROVIDER_ENV_MAP[provider]
    setattr(settings, attr_name, key)

    # Safely update .env line-by-line (never regex-inject raw input)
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
        except OSError:
            pass

    return {
        "message": f"Successfully configured {provider.upper()} API key! Live LLM synthesis active.",
        "provider": provider,
        "status": "ACTIVE"
    }

@router.post("", response_model=ChatResponse)
async def chat_with_airsense(req: ChatRequest, db: Session = Depends(get_db)):
    city_name = req.city_name or "Kharagpur"
    city_obj = db.query(City).filter(City.name.ilike(city_name.strip())).first()
    if not city_obj:
        city_obj = db.query(City).filter(City.name == "Kharagpur").first()
    if not city_obj:
        city_obj = City(id=1, name="Kharagpur", latitude=22.3350, longitude=87.3150)
        
    weather = await fetch_realtime_weather(city_obj.latitude, city_obj.longitude)
    
    # Get latest reading
    latest = None
    if hasattr(city_obj, "id") and city_obj.id:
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
    
    # Neighbourhoods
    neighbourhoods = []
    if hasattr(city_obj, "id") and city_obj.id:
        neighbourhoods = [
            {"name": n.name, "current_aqi": n.current_aqi, "green_cover_pct": n.green_cover_pct}
            for n in db.query(Neighbourhood).filter(Neighbourhood.city_id == city_obj.id).all()
        ]
    
    # Forecast
    forecast = forecast_engine.generate_forecasts(current_pm25, weather, city_obj.name)
    
    # Attribution
    sources = compute_source_attribution(
        current_pm25, 110.0, 32.0, 14.0, 1.2,
        weather.get("wind_speed", 9.0),
        weather.get("wind_direction", 140.0),
        city_obj.name
    )
    
    # Detailed real-time context string for LLM grounding
    forecast_6h = forecast['forecasts'][0]['predicted_aqi'] if forecast.get('forecasts') else 'N/A'
    forecast_24h = forecast['forecasts'][2]['predicted_aqi'] if len(forecast.get('forecasts', [])) > 2 else 'N/A'
    
    context_str = (
        f"Target Domain: {city_obj.name}, India (Lat {city_obj.latitude}, Lon {city_obj.longitude})\n"
        f"Current Observation: AQI = {current_aqi}, PM2.5 = {current_pm25} ug/m3, Dominant Pollutant = {dominant_pollutant}\n"
        f"Meteorology: Temperature {weather.get('temperature')}°C, Humidity {weather.get('relative_humidity')}%, "
        f"Wind Speed {weather.get('wind_speed')} km/h, Wind Direction {weather.get('wind_direction')}°\n"
        f"Source Apportionment: Dominant: {sources.get('dominant_source')}, Traffic: {sources.get('traffic_pct')}%, "
        f"Road Dust: {sources.get('road_dust_pct')}%, Industrial: {sources.get('industrial_pct')}%, Biomass Burning: {sources.get('waste_biomass_pct')}%\n"
        f"Predicted ML Forecast: 6h AQI = {forecast_6h}, 24h Tomorrow AQI = {forecast_24h}\n"
        f"Neighbourhoods Count: {len(neighbourhoods)} monitored zones."
    )
    
    history_dicts = [{"role": m.role, "content": m.content} for m in (req.conversation_history or [])]
    
    # 1. Attempt LLM generation (Gemini / OpenAI / Groq)
    llm_result = await generate_llm_response(
        prompt=req.query,
        context=context_str,
        history=history_dicts,
        api_key=req.api_key,
        provider=req.provider or "auto"
    )
    
    if llm_result and llm_result.get("response"):
        return ChatResponse(
            response=llm_result["response"],
            data_sources=llm_result.get("data_sources", [f"{llm_result.get('provider')} Generative Intelligence Layer"]),
            timestamp=datetime.utcnow(),
            suggested_followups=[
                f"How will {city_obj.name}'s AQI change tomorrow?",
                "What are the best precautions for outdoor exercise?",
                "What is the source breakdown for this city?",
                "Which air purifier filter type works best for PM2.5?"
            ]
        )

    # 2. Seamless Autonomous Environmental RAG Engine
    rag_result = process_airsense_query(
        query=req.query,
        city_name=city_obj.name,
        current_aqi=current_aqi,
        current_pm25=current_pm25,
        dominant_pollutant=dominant_pollutant,
        weather=weather,
        neighbourhoods=neighbourhoods,
        forecast=forecast,
        sources=sources
    )
    
    return ChatResponse(
        response=rag_result["response"],
        data_sources=rag_result.get("data_sources", ["UrbanAir AI Multimodal Knowledge Core"]),
        timestamp=rag_result.get("timestamp", datetime.utcnow()),
        suggested_followups=rag_result.get("suggested_followups", [
            "What is the current AQI?",
            "Why has PM2.5 increased?",
            "What is the expected AQI tomorrow?",
            "How do air purifiers work?"
        ]),
        chart_data=rag_result.get("chart_data")
    )
