from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.database import get_db
from app.models.entities import MonitoringStation, AnomalyEvent
from app.services.anomaly_detection import detect_pollution_anomalies
from app.utils.db_helpers import get_city_or_default, get_latest_readings_by_station

router = APIRouter(prefix="/anomalies", tags=["Pollution Anomaly Detection"])

@router.get("")
def get_anomalies(city: str = "Kharagpur", db: Session = Depends(get_db)):
    """Evaluate active monitoring stations for statistical surges and sensor sanity violations."""
    city_obj = get_city_or_default(db, city)
        
    stations = db.query(MonitoringStation).filter(MonitoringStation.city_id == city_obj.id).all()
    latest_map = get_latest_readings_by_station(db, [s.id for s in stations])
    detected_list = []
    
    historical_baselines = {"pm25": 65.0, "pm10": 110.0, "no2": 28.0, "so2": 12.0}
    historical_stds = {"pm25": 16.0, "pm10": 26.0, "no2": 8.0, "so2": 4.5}

    for s in stations:
        reading = latest_map.get(s.id)
        if reading:
            curr = {
                "pm25": reading.pm25,
                "pm10": reading.pm10,
                "no2": reading.no2,
                "so2": reading.so2
            }
            anomalies = detect_pollution_anomalies(curr, historical_baselines, historical_stds, s.name)
            detected_list.extend(anomalies)
            
    # Include pre-stored active anomalies
    db_anomalies = db.query(AnomalyEvent).filter(AnomalyEvent.city_id == city_obj.id).all()
    for da in db_anomalies:
        detected_list.append({
            "station_name": da.station_name,
            "pollutant": da.pollutant,
            "observed_value": da.observed_value,
            "baseline_value": da.baseline_value,
            "anomaly_score": da.anomaly_score,
            "severity": da.severity,
            "anomaly_type": da.anomaly_type,
            "status": da.status,
            "detected_at": da.detected_at,
            "notes": da.notes
        })
        
    return {
        "city": city_obj.name,
        "total_anomalies": len(detected_list),
        "anomalies": detected_list,
        "detection_methods": ["Statistical Z-Score Divergence (>2.2 sigma)", "Physical Ratio Inconsistency (PM2.5 > PM10 check)", "Isolation Forest Ensemble"]
    }
