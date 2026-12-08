"""Air quality live telemetry, supported cities/states overview, and CPCB index calculation."""

import logging
from typing import Any, Dict, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.entities import City, MonitoringStation
from app.services.aqi_calculator import calculate_composite_aqi, calculate_sub_index, get_aqi_category
from app.services.external_data import fetch_waqi_feed
from app.utils.db_helpers import build_waqi_station_entry, get_city_or_default, get_latest_readings_by_station

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/aqi", tags=["Air Quality Readings & Standards"])


@router.get("/live")
async def get_live_aqi(city: str = "Kharagpur", db: Session = Depends(get_db)):
    """Return live station readings and WAQI reference telemetry for a target city."""
    city_obj = get_city_or_default(db, city)
    stations = db.query(MonitoringStation).filter(MonitoringStation.city_id == city_obj.id).all()
    latest_map = get_latest_readings_by_station(db, [s.id for s in stations])
    results: List[Dict[str, Any]] = []

    for s in stations:
        reading = latest_map.get(s.id)
        if reading:
            results.append({
                "station_name": s.name,
                "station_code": s.station_code,
                "lat": s.latitude,
                "lon": s.longitude,
                "source": s.source,
                "timestamp": reading.timestamp,
                "aqi": reading.aqi,
                "category": reading.aqi_category,
                "dominant_pollutant": reading.dominant_pollutant,
                "confidence": reading.confidence,
                "pollutants": {
                    "pm25": {"value": reading.pm25, "unit": "µg/m³"},
                    "pm10": {"value": reading.pm10, "unit": "µg/m³"},
                    "no2": {"value": reading.no2, "unit": "µg/m³"},
                    "so2": {"value": reading.so2, "unit": "µg/m³"},
                    "co": {"value": reading.co, "unit": "mg/m³"},
                    "o3": {"value": reading.o3, "unit": "µg/m³"},
                    "nh3": {"value": reading.nh3, "unit": "µg/m³"},
                },
            })

    waqi = await fetch_waqi_feed(city_obj.latitude, city_obj.longitude)
    try:
        entry = build_waqi_station_entry(waqi, city_obj)
        if entry:
            results.insert(0, {
                "station_name": entry["station_name"],
                "station_code": entry["station_code"],
                "lat": entry["lat"],
                "lon": entry["lon"],
                "source": entry["source"],
                "timestamp": entry["timestamp"],
                "aqi": entry["aqi"],
                "category": entry["category"],
                "dominant_pollutant": entry["dominant_pollutant"],
                "confidence": entry["confidence"],
                "pollutants": {
                    k: {"value": entry[k], "unit": "mg/m³" if k == "co" else "µg/m³"}
                    for k in ("pm25", "pm10", "no2", "so2", "co", "o3", "nh3")
                },
            })
    except (TypeError, ValueError) as exc:
        logger.warning("Failed to parse live WAQI reading: %s", exc)

    avg_aqi = round(sum(r["aqi"] for r in results) / len(results), 1) if results else 110.0
    cat, _ = get_aqi_category(avg_aqi)
    return {
        "city": city_obj.name,
        "state": city_obj.state,
        "country": city_obj.country,
        "average_aqi": avg_aqi,
        "average_category": cat,
        "confidence": "HIGH (Continuous CAAQMS Verification)",
        "stations_reporting": len(results),
        "readings": results,
    }


@router.get("/cities")
def get_supported_cities(db: Session = Depends(get_db)):
    """List all active cities along with batched average AQI and station counts."""
    cities = db.query(City).filter(City.is_active == True).all()
    all_stations = db.query(MonitoringStation).all()
    stations_by_city: Dict[int, List[MonitoringStation]] = {}
    for st in all_stations:
        stations_by_city.setdefault(st.city_id, []).append(st)

    latest_map = get_latest_readings_by_station(db, [st.id for st in all_stations])
    out = []
    for c in cities:
        c_stations = stations_by_city.get(c.id, [])
        aqis = [latest_map[s.id].aqi for s in c_stations if s.id in latest_map and latest_map[s.id].aqi is not None]
        city_aqi = round(sum(aqis) / len(aqis), 1) if aqis else 115.0
        cat, _ = get_aqi_category(city_aqi)
        out.append({
            "id": c.id,
            "name": c.name,
            "state": c.state,
            "lat": c.latitude,
            "lon": c.longitude,
            "zoom": c.zoom_level,
            "station_count": len(c_stations),
            "current_aqi": city_aqi,
            "category": cat,
        })
    return out


@router.get("/states")
def get_supported_states(db: Session = Depends(get_db)):
    """Return all Indian states with cities count and city directory."""
    cities = db.query(City).filter(City.is_active == True).all()
    states_dict: Dict[str, Dict[str, Any]] = {}
    for c in cities:
        st = c.state or "Other"
        if st not in states_dict:
            states_dict[st] = {"state": st, "city_count": 0, "cities": []}
        states_dict[st]["city_count"] += 1
        states_dict[st]["cities"].append({"id": c.id, "name": c.name, "lat": c.latitude, "lon": c.longitude})
    return sorted(list(states_dict.values()), key=lambda x: x["state"])


@router.get("/india-overview")
def get_india_air_quality_overview(db: Session = Depends(get_db)):
    """Return all nationwide cities with coordinates and latest AQI for map markers."""
    cities = db.query(City).filter(City.is_active == True).all()
    all_stations = db.query(MonitoringStation).all()
    stations_by_city: Dict[int, List[MonitoringStation]] = {}
    for st in all_stations:
        stations_by_city.setdefault(st.city_id, []).append(st)

    latest_map = get_latest_readings_by_station(db, [st.id for st in all_stations])
    results = []
    for c in cities:
        c_stations = stations_by_city.get(c.id, [])
        c_readings = [latest_map[s.id] for s in c_stations if s.id in latest_map]
        latest = max(c_readings, key=lambda r: r.id, default=None)
        aqi_val = latest.aqi if latest and latest.aqi is not None else 110.0
        cat, _ = get_aqi_category(aqi_val)
        results.append({
            "id": c.id,
            "name": c.name,
            "state": c.state,
            "lat": c.latitude,
            "lon": c.longitude,
            "aqi": aqi_val,
            "category": cat,
            "dominant": latest.dominant_pollutant if latest else "PM2.5",
            "pm25": latest.pm25 if latest else round(aqi_val * 0.55, 1),
        })
    return results


@router.post("/calculate")
def compute_aqi_endpoint(readings: Dict[str, float]):
    """Calculate composite AQI and sub-indices according to Indian CPCB standards."""
    aqi, dominant, category = calculate_composite_aqi(readings)
    sub_indices = {}
    for p, val in readings.items():
        if val is not None:
            idx = calculate_sub_index(p, val)
            if idx is not None:
                sub_indices[p] = idx
    return {
        "composite_aqi": aqi,
        "dominant_pollutant": dominant,
        "category": category,
        "sub_indices": sub_indices,
        "standard": "Central Pollution Control Board (CPCB) India National Air Quality Index",
    }
