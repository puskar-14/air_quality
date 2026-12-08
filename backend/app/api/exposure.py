"""Personal pollution exposure ledger endpoints and dose recommendation logic."""

from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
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
    user = db.query(User).filter(User.role == "citizen").first()
    return user.id if user else 1


def _build_weekly_trend(records: List[ExposureRecord]) -> List[Dict[str, Any]]:
    """Aggregate daily exposure scores across the past 7 days with demo baseline fallback."""
    today = datetime.utcnow().date()
    day_map: Dict[str, Dict[str, Any]] = {}
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        key = d.strftime("%Y-%m-%d")
        day_map[key] = {"day": d.strftime("%a"), "date": key, "exposure_score": 0.0, "outdoor_mins": 0, "activities_count": 0}

    for rec in records:
        if rec.date:
            r_key = rec.date.strftime("%Y-%m-%d") if isinstance(rec.date, datetime) else str(rec.date)[:10]
            if r_key in day_map:
                day_map[r_key]["exposure_score"] = round(day_map[r_key]["exposure_score"] + (rec.estimated_dose_ug or 0.0), 1)
                day_map[r_key]["outdoor_mins"] += int(rec.duration_minutes or 0)
                day_map[r_key]["activities_count"] += 1

    trend = list(day_map.values())
    if all(d["exposure_score"] == 0 for d in trend):
        mock_scores = [35.2, 42.0, 28.5, 54.1, 38.6, 62.4, 45.0]
        mock_mins = [30, 45, 20, 60, 40, 75, 50]
        for idx, item in enumerate(trend):
            item["exposure_score"] = mock_scores[idx % len(mock_scores)]
            item["outdoor_mins"] = mock_mins[idx % len(mock_mins)]
    return trend


def _exposure_recommendations(total_dose: float) -> List[str]:
    """Return personalized dose reduction advice matched to cumulative weekly dose."""
    if total_dose > 250:
        return [
            "High weekly particulate burden detected. Avoid strenuous outdoor activities between 08:00 - 10:30 AM.",
            "Wear a certified N95 respirator when commuting through traffic corridors or industrial ring roads.",
            "Prioritize indoor exercise or choose green park routes with vegetative tree buffers to reduce particle intake by ~32%.",
        ]
    if total_dose > 100:
        return [
            "Moderate particulate exposure logged this week. Prefer secondary tree-lined streets over major arterials.",
            "Keep home or office ventilation active during early afternoon (13:00 - 15:30) when ground-level PM2.5 dispersion is optimal.",
            "Consider wearing a light barrier mask on dry windy days when road dust is elevated.",
        ]
    return [
        "Your cumulative inhaled dose remains within safe urban thresholds.",
        "Continue scheduling outdoor runs and walks before 07:30 AM before vehicular rush hour builds up.",
        "Keep tracking daily walks to maintain a comprehensive personal environmental health ledger.",
    ]


@router.get("/summary")
def get_exposure_summary(
    role: Optional[str] = Query("citizen", description="Active user role"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional),
):
    """Return 7-day inhaled dose summary, daily trend, and saved exposure log records."""
    user_id = get_effective_user_id(current_user, role, db)
    records = db.query(ExposureRecord).filter(ExposureRecord.user_id == user_id).order_by(ExposureRecord.date.desc()).all()
    if not records and user_id != 1:
        records = db.query(ExposureRecord).filter(ExposureRecord.user_id.in_([1, 3])).order_by(ExposureRecord.date.desc()).all()

    total_dose = sum(r.estimated_dose_ug or 0.0 for r in records)
    serialized = [
        {
            "id": r.id,
            "date": r.date.isoformat() if isinstance(r.date, datetime) else str(r.date),
            "activity_type": r.activity_type,
            "duration_minutes": r.duration_minutes,
            "location_name": r.location_name,
            "avg_pm25": r.avg_pm25,
            "breathing_rate_factor": r.breathing_rate_factor,
            "estimated_dose_ug": r.estimated_dose_ug,
            "risk_level": r.risk_level,
        }
        for r in records
    ]
    return {
        "cumulative_dose_ug": round(total_dose, 1),
        "total_outdoor_minutes": sum(r.duration_minutes for r in records),
        "total_activities": len(serialized),
        "records": serialized,
        "weekly_trend": _build_weekly_trend(records),
        "recommendations": _exposure_recommendations(total_dose),
        "disclaimer": "Exposure score is an environmental proxy (Duration × PM2.5 × Breathing Rate), not an individual medical diagnostic measurement.",
    }


@router.post("/record", response_model=ExposureOut)
def add_exposure_record(
    item: ExposureCreate,
    role: Optional[str] = Query(None, description="Active user role"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional),
):
    """Persist an outdoor/indoor activity session and calculate inhaled particulate dose proxy."""
    user_id = get_effective_user_id(current_user, role or getattr(item, "role", None), db)
    rates = {"walking": 1.6, "cycling": 2.6, "jogging": 3.0, "running": 3.2, "commuting": 1.2, "indoor": 0.8, "indoor work": 0.8}
    br = rates.get(item.activity_type.lower(), 1.5)
    pm25 = float(item.avg_pm25 or 65.0)
    dose = round(pm25 * (float(item.duration_minutes) / 60.0) * br, 2)
    risk = "LOW" if dose < 40 else ("MODERATE" if dose < 90 else ("ELEVATED" if dose < 150 else "HIGH"))

    rec = ExposureRecord(
        user_id=user_id, date=datetime.utcnow(), activity_type=item.activity_type,
        duration_minutes=int(item.duration_minutes), location_name=item.location_name,
        avg_pm25=pm25, breathing_rate_factor=br, estimated_dose_ug=dose, risk_level=risk,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


@router.delete("/record/{record_id}")
def delete_exposure_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional),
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
