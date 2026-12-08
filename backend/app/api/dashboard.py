from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.models.entities import CitizenReport, AnomalyEvent, SensitiveLocation
from app.services.external_data import fetch_realtime_weather
from app.services.aqi_calculator import get_aqi_category
from app.utils.db_helpers import get_city_or_default, get_city_live_metrics

router = APIRouter(prefix="/dashboard", tags=["Citizen, Researcher & Government Dashboards"])

@router.get("/stats")
async def get_dashboard_stats(city: str = "Kharagpur", db: Session = Depends(get_db)):
    """Return live composite AQI, PM2.5, weather, and alert metrics for a city dashboard."""
    city_obj = get_city_or_default(db, city)
    weather = await fetch_realtime_weather(city_obj.latitude, city_obj.longitude)
    metrics = get_city_live_metrics(db, city_obj.id)

    reports_count = db.query(CitizenReport).count()
    active_anomalies = db.query(AnomalyEvent).filter(AnomalyEvent.status == "ACTIVE").count()
    sensitive_alerts = db.query(SensitiveLocation).filter(
        SensitiveLocation.city_id == city_obj.id,
        SensitiveLocation.is_alert_active == True
    ).count()

    avg_aqi = metrics["avg_aqi"] if metrics["avg_aqi"] is not None else 115.0
    avg_pm25 = metrics["avg_pm25"] if metrics["avg_pm25"] is not None else round(avg_aqi * 0.55, 1)
    cat, _ = get_aqi_category(avg_aqi)

    return {
        "city": city_obj.name,
        "state": city_obj.state,
        "current_aqi": avg_aqi,
        "aqi_category": cat,
        "current_pm25": avg_pm25,
        "dominant_pollutant": metrics["dominant_pollutant"],
        "active_stations": metrics["station_count"],
        "total_reports": reports_count,
        "active_anomalies": active_anomalies,
        "sensitive_locations_alerted": sensitive_alerts,
        "weather": {
            "temperature": weather.get("temperature"),
            "relative_humidity": weather.get("relative_humidity"),
            "wind_speed": weather.get("wind_speed"),
            "wind_direction": weather.get("wind_direction"),
            "condition": weather.get("condition_text")
        },
        "last_synced": datetime.utcnow()
    }
