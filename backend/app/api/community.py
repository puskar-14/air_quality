import os
import re
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from datetime import datetime
from app.database import get_db
from app.models.entities import CitizenReport, User
from app.schemas.schemas import CitizenReportOut
from app.services.vision_verifier import analyze_pollution_evidence_image
from app.utils.security import get_current_user_optional

router = APIRouter(prefix="/community", tags=["Community Network & Evidence Verification"])

ALLOWED_STATUSES = {"SUBMITTED", "INVESTIGATING", "VERIFIED", "RESOLVED", "DISMISSED"}
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB limit


def _sanitize_upload_filename(raw_name: str) -> str:
    """Strip path segments and unsafe characters from uploaded filenames."""
    base = os.path.basename(raw_name or "evidence.jpg")
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned[:100] or "evidence.jpg"

@router.get("/summary")
def get_reports_summary(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Retrieve aggregated stats on citizen reports for fast triage headers."""
    total = db.query(CitizenReport).count()
    submitted = db.query(CitizenReport).filter(CitizenReport.status == "SUBMITTED").count()
    investigating = db.query(CitizenReport).filter(CitizenReport.status == "INVESTIGATING").count()
    verified = db.query(CitizenReport).filter(CitizenReport.status == "VERIFIED").count()
    resolved = db.query(CitizenReport).filter(CitizenReport.status == "RESOLVED").count()
    
    return {
        "total_reports": total,
        "submitted": submitted,
        "investigating": investigating,
        "verified": verified,
        "resolved": resolved
    }

@router.get("/reports", response_model=List[CitizenReportOut])
def get_reports(
    status: Optional[str] = None, 
    city: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """List citizen pollution reports optionally filtered by status or city."""
    query = db.query(CitizenReport)
    if status and status.strip():
        query = query.filter(CitizenReport.status == status.strip())
    if city and city.strip() and city.lower() != "all cities":
        # Search by city name in location
        city_clean = city.strip()
        query = query.filter(CitizenReport.location_name.ilike(f"%{city_clean}%"))
        
    return query.order_by(CitizenReport.created_at.desc()).all()

@router.post("/reports", response_model=CitizenReportOut)
async def submit_report(
    incident_type: str = Form(..., min_length=2, max_length=50),
    location_name: str = Form(..., min_length=2, max_length=150),
    latitude: float = Form(..., ge=-90.0, le=90.0),
    longitude: float = Form(..., ge=-180.0, le=180.0),
    description: str = Form(..., min_length=3, max_length=2000),
    reporter_name: str = Form("Citizen Reporter", max_length=100),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """Submit a new citizen pollution incident report with optional AI vision verification."""
    ai_class = "Unverified Incident Report"
    ai_conf = 0.50
    severity = "MEDIUM"
    priority = 3
    image_url = None

    if file and file.filename:
        safe_name = _sanitize_upload_filename(file.filename)
        _, ext = os.path.splitext(safe_name.lower())
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail="Unsupported image format. Allowed types: .jpg, .jpeg, .png, .webp"
            )
        if file.content_type and not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="Uploaded file must be an image")

        content = await file.read(MAX_UPLOAD_BYTES + 1)
        if len(content) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="Uploaded evidence image exceeds 5 MB limit")

        try:
            if len(content) > 0:
                analysis = analyze_pollution_evidence_image(content, safe_name)
                ai_class = analysis.get("ai_classification", "Visual Verification Complete")
                ai_conf = analysis.get("ai_confidence", 0.85)
                severity = analysis.get("severity", "MEDIUM")
                priority = analysis.get("priority", 2)
                image_url = f"/uploads/{safe_name}"
        except Exception:
            ai_class = "Image Received (Awaiting Officer Review)"
            ai_conf = 0.60

    report = CitizenReport(
        user_id=current_user.id if current_user else None,
        reporter_name=current_user.full_name if (current_user and current_user.full_name) else reporter_name.strip(),
        latitude=latitude,
        longitude=longitude,
        location_name=location_name.strip(),
        incident_type=incident_type.strip(),
        description=description.strip(),
        image_url=image_url,
        ai_classification=ai_class,
        ai_confidence=ai_conf,
        severity=severity,
        priority=priority,
        status="SUBMITTED"
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report

@router.patch("/reports/{report_id}/status")
def update_report_status(
    report_id: int,
    status: str = Query(...),
    admin_notes: Optional[str] = Query(None, max_length=500),
    db: Session = Depends(get_db)
):
    """Update triage lifecycle status and officer dispatch notes for an incident report."""
    normalized_status = status.strip().upper()
    if normalized_status not in ALLOWED_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{status}'. Must be one of: {', '.join(sorted(ALLOWED_STATUSES))}"
        )

    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
        
    report.status = normalized_status
    if admin_notes:
        report.admin_notes = admin_notes.strip()
    report.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(report)
    return report

@router.delete("/reports/{report_id}")
def delete_report(report_id: int, db: Session = Depends(get_db)):
    """Delete a citizen incident report by ID."""
    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Citizen report not found")
        
    db.delete(report)
    db.commit()
    return {"message": "Incident report deleted successfully", "id": report_id}
