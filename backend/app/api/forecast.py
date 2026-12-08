from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.entities import PollutantReading, MonitoringStation
from app.services.external_data import fetch_realtime_weather
from app.services.ml_forecasting import forecast_engine
from app.schemas.schemas import ForecastResponse
from app.utils.db_helpers import get_city_or_default

router = APIRouter(prefix="/forecast", tags=["Pollution Early-Warning & Explainable AI"])

@router.get("", response_model=ForecastResponse)
async def get_forecast(city: str = "Kharagpur", db: Session = Depends(get_db)):
    """Generate 6h, 12h, 24h, and 48h pollutant forecasts with SHAP explainability vectors."""
    city_obj = get_city_or_default(db, city)
        
    weather = await fetch_realtime_weather(city_obj.latitude, city_obj.longitude)
    
    # Get latest PM2.5 reading
    latest_reading = (
        db.query(PollutantReading)
        .join(MonitoringStation)
        .filter(MonitoringStation.city_id == city_obj.id)
        .order_by(PollutantReading.timestamp.desc())
        .first()
    )
    current_pm25 = latest_reading.pm25 if latest_reading and latest_reading.pm25 else 62.5
    
    forecast_data = forecast_engine.generate_forecasts(
        current_pm25=current_pm25,
        weather=weather,
        city_name=city_obj.name
    )
    
    return forecast_data
