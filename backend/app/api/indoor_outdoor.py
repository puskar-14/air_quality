from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models.entities import IndoorReading, User
from app.utils.security import get_current_user_optional
from app.utils.db_helpers import get_city_or_default, get_city_live_metrics

router = APIRouter(prefix="/indoor-outdoor", tags=["Indoor vs Outdoor Air Quality Intelligence"])


class IndoorCreate(BaseModel):
    room_name: str = Field(default="Living Room", min_length=1, max_length=100)
    pm25: float = Field(..., ge=0.0, le=2000.0)
    co2: Optional[float] = Field(default=650.0, ge=250.0, le=10000.0)
    temperature: Optional[float] = Field(default=25.0, ge=-20.0, le=60.0)
    humidity: Optional[float] = Field(default=55.0, ge=0.0, le=100.0)
    city: Optional[str] = Field(default="Kharagpur", max_length=100)


def _build_ventilation_advice(indoor_pm25: float, outdoor_pm25: float, co2_ppm: float, city_name: str):
    ventilation_ok = outdoor_pm25 < 60.0 and outdoor_pm25 < indoor_pm25 * 1.15
    if co2_ppm > 1000 and outdoor_pm25 < 85.0:
        ventilation_ok = True
        recommendation = (
            f"Elevated indoor CO2 ({round(co2_ppm)} ppm). Open windows briefly for 10-15 minutes to flush stale air "
            f"while monitoring {city_name} outdoor PM2.5 ({outdoor_pm25} µg/m³)."
        )
    elif ventilation_ok:
        recommendation = (
            f"Open windows for natural ventilation. {city_name} outdoor air ({outdoor_pm25} µg/m³ PM2.5) "
            f"is cleaner or within safe dispersion limits."
        )
    else:
        recommendation = (
            f"Keep windows closed and operate a True HEPA air purifier. "
            f"{city_name} outdoor PM2.5 is elevated ({outdoor_pm25} µg/m³)."
        )
    return ventilation_ok, recommendation


@router.get("/status")
def get_indoor_status(
    city: str = Query(default="Kharagpur", max_length=100),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Compare persisted indoor readings against live outdoor city PM2.5 and return ventilation advice."""
    user_id = current_user.id if current_user else 1
    city_obj = get_city_or_default(db, city)
    metrics = get_city_live_metrics(db, city_obj.id) if city_obj else {"avg_pm25": 68.0}
    outdoor_pm25 = round(float(metrics["avg_pm25"] if metrics["avg_pm25"] is not None else 68.0), 1)

    recent_logs = (
        db.query(IndoorReading)
        .filter(IndoorReading.user_id == user_id)
        .order_by(IndoorReading.created_at.desc(), IndoorReading.id.desc())
        .limit(10)
        .all()
    )
    latest = recent_logs[0] if recent_logs else None

    indoor_pm25 = round(float(latest.pm25), 1) if latest else 28.5
    indoor_co2 = round(float(latest.co2 or 680.0), 1) if latest else 680.0
    indoor_temp = round(float(latest.temperature or 24.2), 1) if latest else 24.2
    indoor_humidity = round(float(latest.humidity or 52.0), 1) if latest else 52.0
    room_name = latest.room_name if latest else "Living Room / Study"

    ventilation_ok, recommendation = _build_ventilation_advice(
        indoor_pm25, outdoor_pm25, indoor_co2, city_obj.name if city_obj else city
    )

    return {
        "city": city_obj.name if city_obj else city,
        "room_name": room_name,
        "indoor_pm25": indoor_pm25,
        "outdoor_pm25": outdoor_pm25,
        "indoor_co2_ppm": indoor_co2,
        "indoor_temperature": indoor_temp,
        "indoor_humidity": indoor_humidity,
        "ratio_indoor_outdoor": round(indoor_pm25 / max(outdoor_pm25, 1.0), 2),
        "ventilation_beneficial": ventilation_ok,
        "recommendation": recommendation,
        "purifier_recommended": outdoor_pm25 > 60.0 or indoor_pm25 > 35.0,
        "history": [
            {
                "id": r.id,
                "room_name": r.room_name,
                "pm25": r.pm25,
                "co2": r.co2,
                "outdoor_pm25": r.outdoor_pm25,
                "ventilation_recommendation": r.ventilation_recommendation,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in recent_logs
        ],
    }


@router.post("/record")
def record_indoor(
    data: IndoorCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Persist an indoor microclimate sensor reading and compute updated ventilation guidance."""
    user_id = current_user.id if current_user else 1
    city_obj = get_city_or_default(db, data.city)
    metrics = get_city_live_metrics(db, city_obj.id) if city_obj else {"avg_pm25": 68.0}
    outdoor_pm25 = round(float(metrics["avg_pm25"] if metrics["avg_pm25"] is not None else 68.0), 1)

    _, recommendation = _build_ventilation_advice(
        data.pm25, outdoor_pm25, data.co2 or 650.0, city_obj.name if city_obj else (data.city or "Kharagpur")
    )

    rec = IndoorReading(
        user_id=user_id,
        room_name=data.room_name.strip(),
        pm25=data.pm25,
        co2=data.co2,
        temperature=data.temperature,
        humidity=data.humidity,
        outdoor_pm25=outdoor_pm25,
        ventilation_recommendation=recommendation,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec
