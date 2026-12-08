"""AirSense AI conversational intelligence: external LLM gateway and RAG topic handlers."""

import logging
from datetime import datetime
from typing import Any, Callable, Dict, List, Optional, Tuple
import httpx
from app.config import settings
from app.services.aqi_calculator import get_aqi_category

logger = logging.getLogger(__name__)

# ==========================================
# 1. MULTI-MODEL LLM DISPATCHER (Gemini / OpenAI / Groq)
# ==========================================


def _build_openai_style_messages(
    prompt: str, context: str, history: List[Dict[str, str]], system_prefix: str
) -> List[Dict[str, str]]:
    """Build sanitized OpenAI-compatible chat message list with bounded history."""
    messages = [{"role": "system", "content": f"{system_prefix}\n\nGround Truth Context:\n{context}"}]
    for msg in (history or [])[-6:]:
        role = msg.get("role", "user")
        if role in ("user", "assistant") and msg.get("content"):
            messages.append({"role": role, "content": msg["content"]})
    messages.append({"role": "user", "content": prompt})
    return messages


async def generate_gemini_llm(
    prompt: str, context: str, history: List[Dict[str, str]], api_key: str
) -> Optional[str]:
    """Invoke Google Gemini models with fallback ordering."""
    models = ("gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-pro")
    system_text = (
        "You are AirSense AI, the expert real-time atmospheric and environmental intelligence assistant "
        "inside UrbanAir AI. Answer ANY question with scientific precision and practical health/policy guidance.\n\n"
        f"=== REAL-TIME GROUND TRUTH TELEMETRY ===\n{context}\n========================================"
    )
    contents: List[Dict[str, Any]] = [
        {"role": "user", "parts": [{"text": system_text}]},
        {"role": "model", "parts": [{"text": "Understood. I am AirSense AI, ready to help."}]},
    ]
    for msg in (history or [])[-6:]:
        if msg.get("content"):
            contents.append({
                "role": "user" if msg.get("role") == "user" else "model",
                "parts": [{"text": msg["content"]}],
            })
    contents.append({"role": "user", "parts": [{"text": prompt}]})

    payload = {"contents": contents, "generationConfig": {"temperature": 0.4, "maxOutputTokens": 1024}}
    for model in models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    parts = resp.json().get("candidates", [{}])[0].get("content", {}).get("parts", [])
                    if parts and parts[0].get("text"):
                        return parts[0]["text"].strip()
                elif resp.status_code != 404:
                    logger.warning("Gemini %s returned status %s", model, resp.status_code)
        except Exception as exc:
            logger.warning("Gemini %s request failed: %s", model, exc)
    return None


async def _call_chat_completions(
    url: str, model: str, api_key: str, prompt: str, context: str, history: List[Dict[str, str]]
) -> Optional[str]:
    """Shared client helper for OpenAI-compatible chat completion APIs (OpenAI, Groq)."""
    messages = _build_openai_style_messages(
        prompt, context, history, "You are AirSense AI for UrbanAir AI. Answer any question accurately."
    )
    payload = {"model": model, "messages": messages, "temperature": 0.35, "max_tokens": 1000}
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload, headers={"Authorization": f"Bearer {api_key}"})
            if resp.status_code == 200:
                return resp.json()["choices"][0]["message"]["content"].strip()
            logger.warning("LLM endpoint %s returned status %s", model, resp.status_code)
    except Exception as exc:
        logger.warning("LLM endpoint %s request failed: %s", model, exc)
    return None


async def generate_llm_response(
    prompt: str,
    context: str,
    history: Optional[List[Dict[str, str]]] = None,
    api_key: Optional[str] = None,
    provider: Optional[str] = "auto",
) -> Optional[Dict[str, Any]]:
    """Dispatch query to Gemini, OpenAI, or Groq when an API key is available."""
    hist = history or []
    gemini_key = api_key if (api_key and "AIza" in api_key) else (settings.GEMINI_API_KEY or api_key)
    openai_key = api_key if (api_key and "sk-" in api_key) else settings.OPENAI_API_KEY
    groq_key = api_key if (api_key and "gsk_" in api_key) else settings.GROQ_API_KEY

    if gemini_key and provider in ("auto", "gemini"):
        text = await generate_gemini_llm(prompt, context, hist, gemini_key)
        if text:
            return {
                "response": text,
                "provider": "Google Gemini",
                "data_sources": ["Google Gemini Generative AI Layer", "CPCB / WBPCB Active Stations", "Open-Meteo Grid"],
            }

    if openai_key and provider in ("auto", "openai"):
        text = await _call_chat_completions(
            "https://api.openai.com/v1/chat/completions", "gpt-4o-mini", openai_key, prompt, context, hist
        )
        if text:
            return {
                "response": text,
                "provider": "OpenAI (gpt-4o-mini)",
                "data_sources": ["OpenAI GPT-4o-mini Intelligence Layer", "UrbanAir AI Digital Twin Telemetry"],
            }

    if groq_key and provider in ("auto", "groq"):
        text = await _call_chat_completions(
            "https://api.groq.com/openai/v1/chat/completions", "llama-3.3-70b-versatile", groq_key, prompt, context, hist
        )
        if text:
            return {
                "response": text,
                "provider": "Groq LLaMA-3.3-70B",
                "data_sources": ["Groq LLaMA-3.3-70B Inference", "UrbanAir AI Sensor Network"],
            }
    return None


# ==========================================
# 2. AUTONOMOUS ENVIRONMENTAL RAG KNOWLEDGE ENGINE
# ==========================================


def _reply(response: str, data_sources: List[str], followups: List[str], chart_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Construct uniform RAG response dictionary."""
    out: Dict[str, Any] = {
        "response": response,
        "data_sources": data_sources,
        "suggested_followups": followups,
        "timestamp": datetime.utcnow(),
    }
    if chart_data:
        out["chart_data"] = chart_data
    return out


def _handle_current_status(ctx: Dict[str, Any]) -> Dict[str, Any]:
    advisory = (
        "Air quality is degraded. Sensitive citizens should reduce prolonged outdoor exertion."
        if ctx["aqi"] > 100
        else "Ambient air quality is acceptable for outdoor physical activities."
    )
    return _reply(
        f"### Real-Time Air Quality Status: **{ctx['city']}**\n\n"
        f"- **Overall AQI:** **{ctx['aqi']}** ({ctx['cat']})\n"
        f"- **Dominant Pollutant:** **{ctx['dominant']}** ({ctx['pm25']} ug/m3)\n"
        f"- **Meteorology:** Temp **{ctx['temp']}C**, Humidity **{ctx['humidity']}%**, Wind **{ctx['wind_spd']} km/h**\n\n"
        f"**Advisory:** {advisory}",
        [f"CPCB Reference Station ({ctx['city']})", "Open-Meteo Synoptic Grid"],
        ["Why has pollution increased?", "What is the expected AQI tomorrow?", "Can I run outdoors right now?"],
    )


def _handle_source_attribution(ctx: Dict[str, Any]) -> Dict[str, Any]:
    s = ctx["sources"]
    traffic, dust, ind, biomass = s.get("traffic_pct", 38.0), s.get("road_dust_pct", 24.0), s.get("industrial_pct", 18.0), s.get("waste_biomass_pct", 12.0)
    chart_data = {
        "title": "Pollution Source Apportionment Likelihood",
        "series": [
            {"name": "Traffic", "value": traffic},
            {"name": "Road Dust", "value": dust},
            {"name": "Industrial", "value": ind},
            {"name": "Biomass", "value": biomass},
            {"name": "Domestic/Other", "value": s.get("domestic_other_pct", 8.0)},
        ],
    }
    return _reply(
        f"### Source Apportionment & Pollution Drivers: **{ctx['city']}**\n\n"
        f"Primary driver: **{s.get('dominant_source', 'Vehicular Exhaust')}** (~**{traffic}%**).\n"
        f"- Vehicular Emissions: {traffic}% | Road Dust: {dust}% | Industrial: {ind}% | Biomass Burning: {biomass}%\n"
        f"- Wind Speed: **{ctx['wind_spd']} km/h** "
        f"({'Low boundary ventilation traps surface particulates.' if ctx['wind_spd'] < 8 else 'Active wind currents assist dispersion.'})",
        ["CPCB Source Attribution Framework", "WRF-Chem Regional Grid"],
        ["What happens if we reduce traffic by 30%?", "What is the 24-hour forecast?"],
        chart_data=chart_data,
    )


def _handle_forecast(ctx: Dict[str, Any]) -> Dict[str, Any]:
    items = ctx["forecast"].get("forecasts", [])
    if items:
        h6, h24 = items[0], items[2] if len(items) > 2 else items[-1]
        h48 = items[3] if len(items) > 3 else h24
        text = (
            f"### Predictive AI Multi-Horizon Forecast: **{ctx['city']}**\n\n"
            f"- **6h:** Projected AQI **{h6['predicted_aqi']}** ({h6['predicted_category']}) [{h6['confidence']}]\n"
            f"- **24h:** Projected AQI **{h24['predicted_aqi']}** ({h24['predicted_category']}) [{h24['confidence']}]\n"
            f"- **48h:** Projected AQI **{h48['predicted_aqi']}** ({h48['predicted_category']})"
        )
    else:
        text = f"Forecast calculations for {ctx['city']} are synchronizing with Open-Meteo."
    return _reply(
        text,
        ["XGBoost + Random Forest Ensemble", "SHAP TreeExplainer"],
        ["Can I plan an outdoor run tomorrow morning?", "Simulate a 30% traffic reduction"],
    )


def _handle_health(ctx: Dict[str, Any]) -> Dict[str, Any]:
    return _reply(
        f"### Environmental Health Assessment: **{ctx['city']}** (AQI **{ctx['aqi']}**, PM2.5 **{ctx['pm25']} ug/m3**)\n\n"
        f"- **Vulnerable Groups (Asthma, Pregnancy, Children, Elderly):** Fine PM2.5 penetrates deep alveoli; avoid busy junctions.\n"
        f"- **Respirator Masking:** True **N95/FFP2** masks filter >=95% of 0.3 um particles when sealed; cloth/surgical masks leave large lateral gaps.\n"
        f"- **Peak Avoidance:** Limit prolonged exertion between 08:00-10:30 AM and 06:00-08:30 PM.",
        ["WHO Air Quality Guidelines 2021", "ICMR Clinical Guidance"],
        ["What is the best time for outdoor exercise?", "How do HEPA air purifiers work?"],
    )


def _handle_exercise(ctx: Dict[str, Any]) -> Dict[str, Any]:
    return _reply(
        f"### Activity & Workout Advisory: **{ctx['city']}**\n\n"
        f"Cardio exercise elevates minute ventilation from 6 L/min to 60-90 L/min (10x particulate intake).\n"
        f"- **Best Windows:** **06:00-07:30 AM** or **02:30-04:30 PM**.\n"
        f"- **Avoid:** **08:00-10:30 AM** and **06:00-08:30 PM** traffic peaks.\n"
        f"- **Routing:** Park trails cut inhaled burden by ~28% vs arterial roads.",
        ["UrbanAir AI Physiological Model", "Diurnal Dispersion Profiler"],
        ["Recommend a clean low-exposure route", "Log this activity in Personal Exposure"],
    )


def _handle_pollutants(ctx: Dict[str, Any]) -> Dict[str, Any]:
    return _reply(
        f"### Atmospheric Chemistry & Pollutant Guide\n\n"
        f"- **PM2.5 (<2.5 um):** Current **{ctx['pm25']} ug/m3**; penetrates deep lungs/bloodstream.\n"
        f"- **PM10 (2.5-10 um):** Coarse road and construction dust affecting upper airways.\n"
        f"- **NO2 & SO2:** Combustion tracers linked to traffic and fossil fuels.\n"
        f"- **O3:** Secondary photochemical smog formed from NOx + VOCs under sunlight.\n"
        f"- **Standards:** WHO 24h PM2.5 limit is **15 ug/m3**; CPCB NAAQS limit is **60 ug/m3**.",
        ["CPCB National Standards", "WHO Global Guidelines"],
        ["Explain temperature inversion", "How do HEPA air purifiers work?"],
    )


def _handle_indoor(ctx: Dict[str, Any]) -> Dict[str, Any]:
    return _reply(
        f"### Indoor Air Quality & Purification Guide ({ctx['city']}: {ctx['aqi']} AQI)\n\n"
        f"- **True HEPA (H13/H14):** Captures 99.97% of 0.3 um particles; pair with **Activated Carbon** for VOCs.\n"
        f"- **CADR Sizing:** Pick CADR >= 2/3 of room floor area (sq ft).\n"
        f"- **Houseplants Myth:** Real-home plant VOC/PM CADR is <1% of a mechanical purifier; avoid ozone ionizers.",
        ["ASHRAE Indoor Air Guidelines", "EPA Residential Air Cleaners"],
        ["Check Indoor vs Outdoor Monitor", "When should I open windows?"],
    )


def _handle_meteorology(ctx: Dict[str, Any]) -> Dict[str, Any]:
    return _reply(
        f"### Atmospheric Physics & Temperature Inversion in **{ctx['city']}**\n\n"
        f"- **Temperature Inversion:** Rapid nocturnal cooling traps dense cold air beneath warm air aloft, acting like a lid over emissions.\n"
        f"- **Boundary Layer (PBL):** Compresses from ~1,500m (afternoon) down to 200-300m on calm winter mornings.\n"
        f"- **Wind:** Current **{ctx['wind_spd']} km/h** at **{ctx['humidity']}%** humidity.",
        ["Boundary Layer Physics Model", "Open-Meteo Synoptic Grid"],
        ["What is the forecast for tomorrow?", "Simulate a higher wind speed scenario"],
    )


def _handle_policy(_: Dict[str, Any]) -> Dict[str, Any]:
    return _reply(
        "### Environmental Regulations & GRAP Stages (India)\n\n"
        "- **GRAP Stage I (AQI 201-300):** Mechanized sweeping, water sprinkling, waste-burning ban.\n"
        "- **Stage II (301-400):** Diesel generator restrictions and enhanced parking fees.\n"
        "- **Stage III (401-450):** Construction ban and BS-III/BS-IV vehicle curbs.\n"
        "- **Stage IV (>450):** Heavy truck restrictions, school closures, 50% WFH.\n"
        "- **NCAP:** Targets 40% PM reduction across 131 non-attainment cities.",
        ["CPCB GRAP Guidelines", "MoEFCC NCAP Framework"],
        ["What is the current AQI in Delhi?", "Simulate a 50% construction cut"],
    )


def _handle_neighbourhoods(ctx: Dict[str, Any]) -> Dict[str, Any]:
    nbs = ctx["neighbourhoods"]
    if nbs:
        ordered = sorted(nbs, key=lambda x: x.get("current_aqi", 999))
        clean, worst = ordered[0], ordered[-1]
        text = (
            f"### Spatial Air Quality Distribution: **{ctx['city']}**\n\n"
            f"- **Cleanest Area:** **{clean['name']}** ({clean.get('current_aqi')} AQI, canopy {clean.get('green_cover_pct', 15)}%)\n"
            f"- **Highest Exposure:** **{worst['name']}** ({worst.get('current_aqi')} AQI)"
        )
    else:
        text = f"In **{ctx['city']}**, green residential zones show lower particulate levels than highway corridors."
    return _reply(text, ["Urban Digital Twin Grid"], ["Suggest a lower-exposure route", "Check Equity Index"])


_TOPIC_ROUTES: List[Tuple[Tuple[str, ...], Callable[[Dict[str, Any]], Dict[str, Any]]]] = [
    (("current", "now", "today", "status", "how is the air", "reading", "live aqi"), _handle_current_status),
    (("why", "cause", "reason", "source", "contributor", "increase", "spike", "apportionment"), _handle_source_attribution),
    (("forecast", "tomorrow", "future", "predict", "next", "hours", "weekend"), _handle_forecast),
    (("health", "safe", "pregnant", "child", "asthma", "copd", "heart", "lungs", "mask", "n95"), _handle_health),
    (("exercise", "run", "jog", "walk", "cycling", "bike", "sports"), _handle_exercise),
    (("pm2.5", "pm10", "particulate", "no2", "so2", "ozone", "o3", "carbon monoxide", "voc", "pollutant"), _handle_pollutants),
    (("purifier", "hepa", "filter", "cadr", "indoor", "room", "plant", "clean air inside"), _handle_indoor),
    (("inversion", "winter", "weather", "temperature", "wind", "smog", "fog", "rain", "stagnation"), _handle_meteorology),
    (("grap", "ncap", "policy", "government", "regulation", "law", "ban", "odd-even"), _handle_policy),
    (("neighbourhood", "area", "clean", "lowest", "compare", "place", "where", "delhi", "mumbai"), _handle_neighbourhoods),
]


def process_airsense_query(
    query: str,
    city_name: str,
    current_aqi: float,
    current_pm25: float,
    dominant_pollutant: str,
    weather: Dict[str, Any],
    neighbourhoods: List[Dict[str, Any]],
    forecast: Dict[str, Any],
    sources: Dict[str, Any],
) -> Dict[str, Any]:
    """Dispatch user query across specialized environmental RAG domain handlers."""
    q = query.lower().strip()
    cat, _ = get_aqi_category(current_aqi)
    ctx = {
        "city": city_name,
        "aqi": current_aqi,
        "pm25": current_pm25,
        "dominant": dominant_pollutant,
        "cat": cat,
        "temp": weather.get("temperature", 28.0),
        "wind_spd": weather.get("wind_speed", 9.0),
        "humidity": weather.get("relative_humidity", 58.0),
        "neighbourhoods": neighbourhoods,
        "forecast": forecast,
        "sources": sources,
    }
    for keywords, handler in _TOPIC_ROUTES:
        if any(k in q for k in keywords):
            return handler(ctx)

    return _reply(
        f"### Environmental Intelligence Analyst: **{city_name}**\n\n"
        f"Ambient air quality is **{current_aqi} AQI** ({cat}) with **{current_pm25} ug/m3 PM2.5** "
        f"(wind {ctx['wind_spd']} km/h, humidity {ctx['humidity']}%). "
        f"Connect an API key in LLM Settings for unbounded queries, or ask about forecasts, sources, health, purifiers, or GRAP policy.",
        ["UrbanAir AI Knowledge Core", "CPCB National Baseline Grid"],
        ["What is the current AQI?", "Why has PM2.5 increased?", "How do air purifiers work?", "Explain temperature inversion"],
    )
