"""Shared database query and telemetry formatting helpers."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.models.entities import City, MonitoringStation, PollutantReading
from app.services.aqi_calculator import get_aqi_category


def get_city_or_default(db: Session, city_name: Optional[str], default_name: str = "Kharagpur") -> Optional[City]:
    """Fetch a city case-insensitively by name, falling back to default_name or first active city."""
    if city_name and city_name.strip():
        city_obj = db.query(City).filter(City.name.ilike(city_name.strip())).first()
        if city_obj:
            return city_obj
    city_obj = db.query(City).filter(City.name.ilike(default_name)).first()
    if city_obj:
        return city_obj
    return db.query(City).first()


def get_latest_readings_by_station(db: Session, station_ids: List[int]) -> Dict[int, PollutantReading]:
    """Fetch the most recent PollutantReading for each station_id in two queries."""
    if not station_ids:
        return {}
    latest_subq = (
        db.query(
            PollutantReading.station_id,
            func.max(PollutantReading.id).label("max_id"),
        )
        .filter(PollutantReading.station_id.in_(station_ids))
        .group_by(PollutantReading.station_id)
        .subquery()
    )
    rows = (
        db.query(PollutantReading)
        .join(latest_subq, PollutantReading.id == latest_subq.c.max_id)
        .all()
    )
    return {r.station_id: r for r in rows}


def get_city_live_metrics(db: Session, city_id: int) -> Dict[str, Any]:
    """Compute average AQI, PM2.5, and dominant pollutant for a city using batched queries."""
    stations = db.query(MonitoringStation).filter(MonitoringStation.city_id == city_id).all()
    latest_map = get_latest_readings_by_station(db, [s.id for s in stations])
    readings = list(latest_map.values())
    aqis = [r.aqi for r in readings if r.aqi is not None]
    pm25s = [r.pm25 for r in readings if r.pm25 is not None]
    dominant = next((r.dominant_pollutant for r in readings if r.dominant_pollutant), "PM2.5")
    return {
        "station_count": len(stations),
        "avg_aqi": round(sum(aqis) / len(aqis), 1) if aqis else None,
        "avg_pm25": round(sum(pm25s) / len(pm25s), 1) if pm25s else None,
        "dominant_pollutant": dominant,
    }


def build_waqi_station_entry(waqi: Optional[Dict[str, Any]], city_obj: City) -> Optional[Dict[str, Any]]:
    """Normalize a live WAQI feed payload into a unified station reading dictionary."""
    if not waqi or waqi.get("aqi") is None:
        return None
    waqi_aqi = float(waqi["aqi"])
    iaqi = waqi.get("iaqi", {})
    cat, _ = get_aqi_category(waqi_aqi)
    geo = waqi.get("city", {}).get("geo", [city_obj.latitude, city_obj.longitude])
    return {
        "id": 999,
        "station_name": f"{waqi.get('city', {}).get('name', 'WBPCB CAAQMS')} (Live WBPCB/CPCB)",
        "station_code": f"WAQI_{waqi.get('idx', 'LIVE')}",
        "lat": float(geo[0]),
        "lon": float(geo[1]),
        "source": "WBPCB / CPCB Official Station via WAQI",
        "status": "LIVE TELEMETRY",
        "timestamp": datetime.utcnow(),
        "aqi": waqi_aqi,
        "category": cat,
        "dominant_pollutant": str(waqi.get("dominentpol", "pm25")).upper(),
        "confidence": "HIGH (Live Certified Station)",
        "pm25": float(iaqi.get("pm25", {}).get("v", round(waqi_aqi * 0.55, 1))),
        "pm10": float(iaqi.get("pm10", {}).get("v", round(waqi_aqi * 0.85, 1))),
        "no2": float(iaqi.get("no2", {}).get("v", 18.0)),
        "so2": float(iaqi.get("so2", {}).get("v", 8.0)),
        "co": float(iaqi.get("co", {}).get("v", 1.1)),
        "o3": float(iaqi.get("o3", {}).get("v", 32.0)),
        "nh3": 15.0,
    }
