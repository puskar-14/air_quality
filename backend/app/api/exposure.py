from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from app.database import get_db
from app.models.entities import User, ExposureRecord
from app.schemas.schemas import ExposureCreate, ExposureOut
from app.utils.security import get_current_user_optional

router = APIRouter(prefix="/exposure", tags=["Personal Pollution Exposure Score"])

def get_effective_user_id(current_user: Optional[User], role: Optional[str], db: Session) -> int:
    """Resolve authenticated user ID or fall back to matching demo role user."""
    if current_user:
        return current_user.id
    if role:
        user = db.query(User).filter(User.role == role.lower()).first()
        if user:
            return user.id
    # Default to citizen (id 3) or sample user
    user = db.query(User).filter(User.role == "citizen").first()
    return user.id if user else 1

@router.get("/summary")
def get_exposure_summary(
    role: Optional[str] = Query("citizen", description="Active user role"),
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user_optional)
):
    """Return 7-day inhaled dose summary, daily trend, and saved exposure log records."""
    user_id = get_effective_user_id(current_user, role, db)
    
    # Query records for this user (or fallback across sample users 1 and 3 if empty)
    records = db.query(ExposureRecord).filter(ExposureRecord.user_id == user_id).order_by(ExposureRecord.date.desc()).all()
    if not records and user_id != 1:
        # Fallback to general sample records so initial experience is populated
        records = db.query(ExposureRecord).filter(ExposureRecord.user_id.in_([1, 3])).order_by(ExposureRecord.date.desc()).all()
    
    total_dose = sum(r.estimated_dose_ug or 0.0 for r in records)
    total_minutes = sum(r.duration_minutes for r in records)
    
    # Dynamic 7-day daily breakdown (past 7 days up to today)
    today = datetime.utcnow().date()
    day_map: Dict[str, Dict[str, Any]] = {}
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        date_key = d.strftime("%Y-%m-%d")
        day_str = d.strftime("%a")
        day_map[date_key] = {
            "day": day_str,
            "date": date_key,
            "exposure_score": 0.0,
            "outdoor_mins": 0,
            "activities_count": 0
        }
    
    for r in records:
        if r.date:
            r_date_key = r.date.strftime("%Y-%m-%d") if isinstance(r.date, datetime) else str(r.date)[:10]
            if r_date_key in day_map:
                day_map[r_date_key]["exposure_score"] = round(day_map[r_date_key]["exposure_score"] + (r.estimated_dose_ug or 0.0), 1)
                day_map[r_date_key]["outdoor_mins"] += int(r.duration_minutes or 0)
                day_map[r_date_key]["activities_count"] += 1
                
    weekly_trend = list(day_map.values())
    
    # Ensure baseline readability if no activity yet for mock realism
    if all(d["exposure_score"] == 0 for d in weekly_trend):
        mock_scores = [35.2, 42.0, 28.5, 54.1, 38.6, 62.4, 45.0]
        mock_mins = [30, 45, 20, 60, 40, 75, 50]
        for idx, item in enumerate(weekly_trend):
            item["exposure_score"] = mock_scores[idx % len(mock_scores)]
            item["outdoor_mins"] = mock_mins[idx % len(mock_mins)]
    
    # Serialize records list
    serialized_records = []
    for r in records:
        date_iso = r.date.isoformat() if isinstance(r.date, datetime) else str(r.date)
        serialized_records.append({
            "id": r.id,
            "date": date_iso,
            "activity_type": r.activity_type,
            "duration_minutes": r.duration_minutes,
            "location_name": r.location_name,
            "avg_pm25": r.avg_pm25,
            "breathing_rate_factor": r.breathing_rate_factor,
            "estimated_dose_ug": r.estimated_dose_ug,
            "risk_level": r.risk_level
        })
    
    # Context-aware health recommendations based on cumulative dose
    if total_dose > 250:
        recommendations = [
            "High weekly particulate burden detected. Avoid strenuous outdoor activities between 08:00 - 10:30 AM.",
            "Wear a certified N95 respirator when commuting through traffic corridors or industrial ring roads.",
            "Prioritize indoor exercise or choose green park routes with vegetative tree buffers to reduce particle intake by ~32%."
        ]
    elif total_dose > 100:
        recommendations = [
            "Moderate particulate exposure logged this week. Prefer secondary tree-lined streets over major arterials.",
            "Keep home or office ventilation active during early afternoon (13:00 - 15:30) when ground-level PM2.5 dispersion is optimal.",
            "Consider wearing a light barrier mask on dry windy days when road dust is elevated."
        ]
    else:
        recommendations = [
            "Your cumulative inhaled dose remains within safe urban thresholds.",
            "Continue scheduling outdoor runs and walks before 07:30 AM before vehicular rush hour builds up.",
            "Keep tracking daily walks to maintain a comprehensive personal environmental health ledger."
        ]
    
    return {
        "cumulative_dose_ug": round(total_dose, 1),
        "total_outdoor_minutes": total_minutes,
        "total_activities": len(serialized_records),
        "records": serialized_records,
        "weekly_trend": weekly_trend,
        "recommendations": recommendations,
        "disclaimer": "Exposure score is an environmental proxy (Duration × PM2.5 × Breathing Rate), not an individual medical diagnostic measurement."
    }

@router.post("/record", response_model=ExposureOut)
def add_exposure_record(
    item: ExposureCreate, 
    role: Optional[str] = Query(None, description="Active user role"),
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user_optional)
):
    """Persist an outdoor/indoor activity session and calculate inhaled particulate dose proxy."""
    user_id = get_effective_user_id(current_user, role or getattr(item, "role", None), db)
    
    # Breathing rate factors: Rest = 1.0, Walking = 1.6, Jogging/Cycling = 2.8
    rates = {
        "walking": 1.6, 
        "cycling": 2.6, 
        "jogging": 3.0, 
        "running": 3.2,
        "commuting": 1.2, 
        "indoor": 0.8,
        "indoor work": 0.8
    }
    br = rates.get(item.activity_type.lower(), 1.5)
    
    pm25 = float(item.avg_pm25 or 65.0)
    # Inhaled proxy: concentration * duration(hours) * breathing rate factor
    dose = round(pm25 * (float(item.duration_minutes) / 60.0) * br, 2)
    risk = "LOW" if dose < 40 else ("MODERATE" if dose < 90 else ("ELEVATED" if dose < 150 else "HIGH"))
    
    rec = ExposureRecord(
        user_id=user_id,
        date=datetime.utcnow(),
        activity_type=item.activity_type,
        duration_minutes=int(item.duration_minutes),
        location_name=item.location_name,
        avg_pm25=pm25,
        breathing_rate_factor=br,
        estimated_dose_ug=dose,
        risk_level=risk
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec

@router.delete("/record/{record_id}")
def delete_exposure_record(
    record_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user_optional)
):
    """Delete an exposure log record after verifying ownership or admin role."""
    rec = db.query(ExposureRecord).filter(ExposureRecord.id == record_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Exposure log not found")
    if current_user and current_user.role != "admin" and rec.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete another user's exposure log")
    
    db.delete(rec)
    db.commit()
    return {"message": "Exposure log deleted successfully", "id": record_id}
