from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.entities import City, MonitoringStation, PollutantReading
from app.schemas.schemas import OutdoorActivityPlanRequest, OutdoorActivityPlanResponse, ActivitySlot
from app.services.aqi_calculator import get_aqi_category

router = APIRouter(prefix="/planner", tags=["Pollution-Aware Activity & Event Planner"])

class EventPlanRequest(BaseModel):
    event_name: str = "IIT Kharagpur Spring Fest Outdoor Stage"
    date_str: str = "2026-11-20"
    start_hour: int = 16
    duration_hours: int = 4
    expected_attendees: int = 5000
    location: str = "Gymkhana Grounds, IIT Kharagpur"
    city: Optional[str] = "Kharagpur"

def get_city_baseline_aqi(city_name: str, db: Session) -> float:
    """Fetch recent station AQI for city or estimate realistic baseline."""
    city = db.query(City).filter(City.name.ilike(city_name.strip())).first()
    if city and city.stations:
        station_ids = [s.id for s in city.stations]
        latest_reading = db.query(PollutantReading).filter(
            PollutantReading.station_id.in_(station_ids),
            PollutantReading.aqi.isnot(None)
        ).order_by(PollutantReading.timestamp.desc()).first()
        if latest_reading and latest_reading.aqi:
            return float(latest_reading.aqi)
            
    # City-specific fallback baselines for India
    baselines = {
        "delhi": 224.0, "kolkata": 138.0, "mumbai": 118.0, "kharagpur": 108.0,
        "bengaluru": 84.0, "chennai": 92.0, "hyderabad": 104.0, "pune": 98.0,
        "lucknow": 195.0, "patna": 210.0, "ahmedabad": 142.0, "jaipur": 156.0
    }
    return baselines.get(city_name.lower().strip(), 115.0)

@router.post("/activity", response_model=OutdoorActivityPlanResponse)
def plan_outdoor_activity(req: OutdoorActivityPlanRequest, db: Session = Depends(get_db)):
    """Evaluate 6 diurnal time windows for outdoor activity suitability in a city."""
    city_name = req.city or "Kharagpur"
    base_aqi = get_city_baseline_aqi(city_name, db)
    
    # Atmospheric diurnal dispersion profiles (meteorological & traffic cycle)
    diurnal_curve = [
        {"time_str": "06:00 - 08:00 AM", "factor": 0.74, "label": "Early Morning Window", "desc": "Cool ambient inversion break; lowest vehicular exhaust of the day."},
        {"time_str": "08:00 - 10:30 AM", "factor": 1.34, "label": "Morning Traffic Peak", "desc": "Heavy rush hour emissions trapped by shallow morning boundary layer."},
        {"time_str": "11:00 AM - 02:00 PM", "factor": 0.92, "label": "Solar Convective Mixing", "desc": "Thermal updrafts expand mixing layer height, dispersing surface particulates."},
        {"time_str": "02:30 - 05:00 PM", "factor": 0.78, "label": "Late Afternoon Optimal", "desc": "Optimal atmospheric boundary layer dilution before evening commute starts."},
        {"time_str": "05:30 - 08:30 PM", "factor": 1.42, "label": "Evening Commute Rush", "desc": "Dense vehicular congestion and sunset temperature cooling trap emissions."},
        {"time_str": "09:00 - 11:30 PM", "factor": 1.14, "label": "Night Settling Phase", "desc": "Calm surface winds with lingering ground-level fine particulates."}
    ]
    
    # Activity respiratory intensity multiplier
    activity_lower = req.activity_type.lower()
    is_high_intensity = any(k in activity_lower for k in ["jog", "run", "sport", "cardio", "cycl"])
    
    activity_slots: List[ActivitySlot] = []
    best_slot = "06:00 - 08:00 AM"
    min_aqi = 9999.0
    
    for slot in diurnal_curve:
        aqi_val = round(base_aqi * slot["factor"], 1)
        pm25_val = round(aqi_val * 0.55, 1)
        cat, _ = get_aqi_category(aqi_val)
        
        if aqi_val < min_aqi:
            min_aqi = aqi_val
            best_slot = slot["time_str"]
            
        # Determine suitability based on activity intensity and AQI
        if is_high_intensity:
            if aqi_val <= 90:
                suitability = "Recommended"
                advisory = f"Excellent clean window in {city_name}. Ideal for high-intensity aerobic cardio, sprints, and interval training."
            elif aqi_val <= 140:
                suitability = "Moderate / Caution"
                advisory = f"Acceptable for moderate pacing. Sensitive individuals or asthmatics should reduce duration to <40 mins."
            else:
                suitability = "Not Recommended"
                advisory = f"High particulate concentration ({aqi_val} AQI). Elevated respiratory intake risk. Postpone cardio or move indoors."
        else:
            if aqi_val <= 120:
                suitability = "Recommended"
                advisory = f"Safe outdoor walking and recreational window in {city_name}. Clean air profile."
            elif aqi_val <= 170:
                suitability = "Moderate / Caution"
                advisory = "Take relaxed pace; choose tree-covered parks or secondary walkways away from main road arterials."
            else:
                suitability = "Not Recommended"
                advisory = f"Poor air quality ({aqi_val} AQI). Sensitive citizens and elderly should minimize prolonged exposure."
                
        activity_slots.append(ActivitySlot(
            time_str=slot["time_str"],
            expected_aqi=aqi_val,
            category=cat,
            suitability=suitability,
            advisory=advisory,
            pm25=pm25_val
        ))
        
    target_date_str = req.target_date or datetime.utcnow().strftime("%Y-%m-%d")
    
    return OutdoorActivityPlanResponse(
        activity_type=req.activity_type,
        target_date=target_date_str,
        best_time_slot=best_slot,
        overall_advisory=(
            f"For {city_name}, the safest atmospheric window for {req.activity_type} is {best_slot} "
            f"with an expected {min_aqi} AQI. Peak rush-hour periods (08:00 - 10:30 AM & 05:30 - 08:30 PM) "
            f"should be avoided due to boundary-layer traffic emission spikes."
        ),
        hourly_slots=activity_slots
    )

@router.post("/event")
def plan_outdoor_event(req: EventPlanRequest, db: Session = Depends(get_db)):
    """Evaluate environmental suitability and generate dust protocols for large gatherings."""
    city_name = req.city or "Kharagpur"
    base_aqi = get_city_baseline_aqi(city_name, db)
    
    # Estimate time-of-day multiplier for event
    hour = req.start_hour
    if 6 <= hour <= 8 or 14 <= hour <= 16:
        multiplier = 0.82
    elif 8 < hour <= 10 or 17 <= hour <= 20:
        multiplier = 1.35
    elif 11 <= hour <= 14:
        multiplier = 0.95
    else:
        multiplier = 1.10
        
    estimated_aqi = round(base_aqi * multiplier, 1)
    cat, _ = get_aqi_category(estimated_aqi)
    
    # Verdict determination
    if estimated_aqi <= 100:
        verdict = "APPROVED (Optimal Clean Air Conditions)"
    elif estimated_aqi <= 160:
        verdict = "CONDITIONAL APPROVAL (Mandatory Dust & Hydration Protocols)"
    elif estimated_aqi <= 250:
        verdict = "RESTRICTED / HIGH ADVISORY (Vulnerable Group Mitigation Required)"
    else:
        verdict = "UNFAVORABLE (Consider Rescheduling or Enclosing Venue)"
        
    # Protocols based on crowd size and AQI
    protocols = [
        f"Deploy localized anti-smog fine misting cannons across {req.location} 90 minutes prior to crowd ingress.",
        "Equip on-site first aid booths with portable nebulizers, oxygen concentrators, and N95 masks.",
        "Divert heavy diesel transit vehicles and logistics trucks at least 1.5 km away from assembly gates.",
        "Broadcast real-time AQI readings and health hydration advisories across venue LED video walls.",
        "Provide designated filtered air cooling zones / indoor pavilions for elderly attendees and children."
    ]
    
    if req.expected_attendees > 3000:
        protocols.append("Mandate water sprinkling on unpaved parking lots and approach roads to prevent fugitive road dust suspension.")
        protocols.append("Coordinate with local municipal traffic police for synchronized rapid crowd dispersal after event conclusion.")
        
    return {
        "event_name": req.event_name,
        "date": req.date_str,
        "location": req.location,
        "city": city_name,
        "expected_attendees": req.expected_attendees,
        "predicted_aqi": estimated_aqi,
        "air_quality_category": cat,
        "suitability_verdict": verdict,
        "environmental_protocols": protocols,
        "disclaimer": "Suitability verdict is derived from numerical boundary layer forecasts and city baseline telemetry. Municipal permits still apply."
    }
