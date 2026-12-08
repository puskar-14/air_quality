import httpx
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List
from app.config import settings

logger = logging.getLogger(__name__)

# In-memory bounded short-term cache to respect external rate limits
_CACHE: Dict[str, Dict[str, Any]] = {}
MAX_CACHE_ENTRIES = 256


def get_from_cache(key: str) -> Optional[Any]:
    """Retrieve a cached entry if it has not exceeded CACHE_EXPIRY_SECONDS."""
    entry = _CACHE.get(key)
    if not entry:
        return None
    if (datetime.utcnow() - entry["timestamp"]).total_seconds() < settings.CACHE_EXPIRY_SECONDS:
        return entry["data"]
    _CACHE.pop(key, None)
    return None


def set_cache(key: str, data: Any):
    """Store a cache entry while bounding total in-memory cache size."""
    if len(_CACHE) >= MAX_CACHE_ENTRIES:
        now = datetime.utcnow()
        expired = [k for k, v in _CACHE.items() if (now - v["timestamp"]).total_seconds() >= settings.CACHE_EXPIRY_SECONDS]
        for k in expired:
            _CACHE.pop(k, None)
        if len(_CACHE) >= MAX_CACHE_ENTRIES:
            oldest_key = min(_CACHE, key=lambda k: _CACHE[k]["timestamp"])
            _CACHE.pop(oldest_key, None)
    _CACHE[key] = {
        "timestamp": datetime.utcnow(),
        "data": data
    }

async def fetch_realtime_weather(lat: float, lon: float) -> Dict[str, Any]:
    """
    Fetch real-time meteorological conditions from Open-Meteo API.
    Does not require an API key and provides accurate physics-based weather data.
    """
    cache_key = f"weather_{round(lat, 3)}_{round(lon, 3)}"
    cached = get_from_cache(cache_key)
    if cached:
        return cached

    url = f"{settings.OPEN_METEO_BASE_URL}/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,precipitation,surface_pressure,wind_speed_10m,wind_direction_10m,weather_code",
        "hourly": "temperature_2m,relative_humidity_2m,precipitation,surface_pressure,wind_speed_10m,wind_direction_10m",
        "timezone": "Asia/Kolkata",
        "forecast_days": 3
    }
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, params=params)
            if resp.status_code == 200:
                data = resp.json()
                current = data.get("current", {})
                weather_data = {
                    "temperature": current.get("temperature_2m"),
                    "relative_humidity": current.get("relative_humidity_2m"),
                    "precipitation": current.get("precipitation"),
                    "surface_pressure": current.get("surface_pressure"),
                    "wind_speed": current.get("wind_speed_10m"),
                    "wind_direction": current.get("wind_direction_10m"),
                    "weather_code": current.get("weather_code"),
                    "condition_text": _weather_code_to_text(current.get("weather_code")),
                    "hourly": data.get("hourly", {}),
                    "source": "Open-Meteo (Live Global Numerical Weather Prediction)",
                    "timestamp": datetime.utcnow(),
                    "is_live": True
                }
                set_cache(cache_key, weather_data)
                return weather_data
    except Exception as e:
        logger.error(f"Error fetching Open-Meteo weather: {e}")

    # Fallback to realistic Kharagpur meteorological baseline if external API is temporarily unreachable
    return {
        "temperature": 27.5,
        "relative_humidity": 68.0,
        "precipitation": 0.0,
        "surface_pressure": 1012.0,
        "wind_speed": 8.5,
        "wind_direction": 140.0,
        "weather_code": 1,
        "condition_text": "Mainly Clear",
        "source": "Historical Baseline (Network Fallback)",
        "timestamp": datetime.utcnow(),
        "is_live": False
    }

async def fetch_openaq_readings(lat: float, lon: float, radius_meters: int = 40000) -> Optional[List[Dict[str, Any]]]:
    """
    Fetch live air quality measurements from OpenAQ.
    """
    cache_key = f"openaq_{round(lat, 3)}_{round(lon, 3)}"
    cached = get_from_cache(cache_key)
    if cached:
        return cached

    url = f"{settings.OPENAQ_BASE_URL}/locations"
    headers = {}
    if settings.OPENAQ_API_KEY:
        headers["X-API-Key"] = settings.OPENAQ_API_KEY

    params = {
        "coordinates": f"{lat},{lon}",
        "radius": radius_meters,
        "limit": 10
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, params=params, headers=headers)
            if resp.status_code == 200:
                data = resp.json()
                results = data.get("results", [])
                if results:
                    set_cache(cache_key, results)
                    return results
    except Exception as e:
        logger.warning(f"OpenAQ API query error: {e}")

    return None

async def fetch_waqi_feed(lat: float, lon: float) -> Optional[Dict[str, Any]]:
    """
    Fetch real-time station AQI feed from WAQI (aqicn.org) if WAQI_API_TOKEN is configured.
    Provides direct live telemetry from official CPCB/WBPCB monitors in India.
    """
    if not settings.WAQI_API_TOKEN:
        return None

    cache_key = f"waqi_{round(lat, 3)}_{round(lon, 3)}"
    cached = get_from_cache(cache_key)
    if cached:
        return cached

    url = f"https://api.waqi.info/feed/geo:{lat};{lon}/?token={settings.WAQI_API_TOKEN}"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                data = resp.json()
                if data.get("status") == "ok":
                    set_cache(cache_key, data.get("data"))
                    return data.get("data")
    except Exception as e:
        logger.warning(f"WAQI API query error: {e}")

    return None

def _weather_code_to_text(code: Optional[int]) -> str:
    if code is None:
        return "Fair"
    if code == 0:
        return "Clear Sky"
    elif code in [1, 2, 3]:
        return "Partly Cloudy"
    elif code in [45, 48]:
        return "Foggy / Hazy"
    elif code in [51, 53, 55]:
        return "Light Drizzle"
    elif code in [61, 63, 65]:
        return "Rain"
    elif code in [80, 81, 82]:
        return "Rain Showers"
    elif code in [95, 96, 99]:
        return "Thunderstorm"
    return "Fair"
