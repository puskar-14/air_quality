import numpy as np
from datetime import datetime
from typing import Dict, Any, List

def detect_pollution_anomalies(
    current_readings: Dict[str, float],
    historical_mean: Dict[str, float],
    historical_std: Dict[str, float],
    station_name: str = "IIT Kharagpur Main Campus"
) -> List[Dict[str, Any]]:
    """
    Dual-stage anomaly detection combining Z-score statistical divergence
    and domain-physics rules (sensor inconsistency vs genuine episodic event).
    """
    anomalies = []
    
    # 1. Physical sanity check: PM2.5 cannot physically exceed PM10 (PM2.5 is a subset of PM10)
    pm25 = current_readings.get("pm25")
    pm10 = current_readings.get("pm10")
    if pm25 is not None and pm10 is not None and pm10 > 0:
        if pm25 > pm10 * 1.15: # 15% tolerance for measurement instrument calibration drift
            anomalies.append({
                "station_name": station_name,
                "pollutant": "PM2.5/PM10 Ratio Inconsistency",
                "observed_value": round(pm25, 1),
                "baseline_value": round(pm10, 1),
                "anomaly_score": 0.92,
                "severity": "HIGH",
                "anomaly_type": "Sensor Calibration Fault",
                "status": "FLAGGED",
                "detected_at": datetime.utcnow(),
                "notes": f"Physics violation detected: PM2.5 ({pm25} µg/m³) exceeds PM10 ({pm10} µg/m³) beyond instrument tolerance. Sensor inspection recommended."
            })

    # 2. Check each pollutant for extreme spikes (Z-score > 2.5)
    for pollutant in ["pm25", "pm10", "no2", "so2"]:
        obs = current_readings.get(pollutant)
        mean_val = historical_mean.get(pollutant, 65.0)
        std_val = historical_std.get(pollutant, 18.0)
        
        if obs is not None and std_val > 0:
            z_score = (obs - mean_val) / std_val
            if z_score > 2.2: # Statistically significant surge (>97.5th percentile)
                severity = "CRITICAL" if z_score > 3.5 else ("HIGH" if z_score > 2.8 else "MEDIUM")
                anomaly_type = "Sudden Local Emission Spike" if z_score < 4.0 else "Severe Episodic Surge"
                
                anomalies.append({
                    "station_name": station_name,
                    "pollutant": pollutant.upper(),
                    "observed_value": round(obs, 1),
                    "baseline_value": round(mean_val, 1),
                    "anomaly_score": round(min(1.0, z_score / 4.0), 2),
                    "severity": severity,
                    "anomaly_type": anomaly_type,
                    "status": "ACTIVE",
                    "detected_at": datetime.utcnow(),
                    "notes": f"Observed {pollutant.upper()} value of {obs} µg/m³ deviates by +{round(z_score, 1)} standard deviations from normal baseline ({mean_val} µg/m³)."
                })

    return anomalies
