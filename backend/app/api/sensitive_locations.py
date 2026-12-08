from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.entities import SensitiveLocation
from app.utils.db_helpers import get_city_or_default

router = APIRouter(prefix="/sensitive-locations", tags=["Sensitive Location Protection"])

@router.get("")
def get_sensitive_locations(city: str = "Kharagpur", db: Session = Depends(get_db)):
    """List schools, colleges, hospitals, and parks under active air quality surveillance."""
    city_obj = get_city_or_default(db, city)
        
    locations = db.query(SensitiveLocation).filter(SensitiveLocation.city_id == city_obj.id).all()
    return [
        {
            "id": l.id,
            "name": l.name,
            "category": l.category,
            "lat": l.latitude,
            "lon": l.longitude,
            "current_aqi": l.current_aqi,
            "current_category": l.current_category,
            "advisory": l.advisory,
            "alert_active": l.is_alert_active
        }
        for l in locations
    ]
