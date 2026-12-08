from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.entities import PollutantReading, MonitoringStation
from app.services.external_data import fetch_realtime_weather
from app.services.source_attribution import compute_source_attribution
from app.schemas.schemas import SourceAttributionOut
from app.utils.db_helpers import get_city_or_default

router = APIRouter(prefix="/source-attribution", tags=["AI Pollution Source Attribution"])

@router.get("", response_model=SourceAttributionOut)
async def get_attribution(city: str = "Kharagpur", db: Session = Depends(get_db)):
    """Compute chemical mass balance source attribution across traffic, dust, industry, and biomass."""
    city_obj = get_city_or_default(db, city)
        
    weather = await fetch_realtime_weather(city_obj.latitude, city_obj.longitude)
    
    latest = (
        db.query(PollutantReading)
        .join(MonitoringStation)
        .filter(MonitoringStation.city_id == city_obj.id)
        .order_by(PollutantReading.timestamp.desc())
        .first()
    )
    pm25 = latest.pm25 if latest and latest.pm25 else 64.0
    pm10 = latest.pm10 if latest and latest.pm10 else 108.0
    no2 = latest.no2 if latest and latest.no2 else 32.0
    so2 = latest.so2 if latest and latest.so2 else 14.0
    co = latest.co if latest and latest.co else 1.2
    
    attribution = compute_source_attribution(
        pm25=pm25,
        pm10=pm10,
        no2=no2,
        so2=so2,
        co=co,
        wind_speed=weather.get("wind_speed", 9.0),
        wind_direction=weather.get("wind_direction", 140.0),
        city_name=city_obj.name
    )
    
    return attribution
