"""Shared database query helpers to prevent duplicate lookup boilerplate and N+1 queries."""

from typing import Dict, List, Optional
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.models.entities import City, MonitoringStation, PollutantReading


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
    """Fetch the most recent PollutantReading for each station_id in 2 queries instead of N+1."""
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


def get_city_live_metrics(db: Session, city_id: int) -> Dict[str, Optional[float]]:
    """Compute average AQI, PM2.5, and dominant pollutant for a city using a single batched query."""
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
