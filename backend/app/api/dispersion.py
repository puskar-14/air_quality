from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.services.external_data import fetch_realtime_weather
from app.services.dispersion_model import calculate_dispersion_vectors
from app.utils.db_helpers import get_city_or_default

router = APIRouter(prefix="/dispersion", tags=["Pollution Migration and Dispersion Tracking"])

@router.get("")
async def get_dispersion(
    city: str = "Kharagpur",
    source_lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0),
    source_lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0),
    db: Session = Depends(get_db)
):
    """Calculate Gaussian plume dispersion vectors based on live city wind telemetry."""
    city_obj = get_city_or_default(db, city)
        
    lat = source_lat or city_obj.latitude
    lon = source_lon or city_obj.longitude
    
    weather = await fetch_realtime_weather(lat, lon)
    wind_spd = weather.get("wind_speed", 10.0)
    wind_dir = weather.get("wind_direction", 140.0)
    
    dispersion_data = calculate_dispersion_vectors(
        origin_lat=lat,
        origin_lon=lon,
        wind_speed_kmh=wind_spd,
        wind_dir_deg=wind_dir,
        source_pm25=75.0
    )
    
    return {
        "city": city_obj.name,
        "meteorological_conditions": weather,
        "dispersion": dispersion_data
    }
