from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.database import get_db
from app.models.entities import Neighbourhood
from app.services.equity_engine import compute_neighbourhood_equity
from app.utils.db_helpers import get_city_or_default

router = APIRouter(prefix="/equity", tags=["Air Quality Equity Index"])

@router.get("")
def get_equity_index(city: str = "Kharagpur", db: Session = Depends(get_db)):
    """Compute Air Quality Equity Index (AQEI) rankings across neighbourhoods in a city."""
    city_obj = get_city_or_default(db, city)
        
    neighbourhoods = db.query(Neighbourhood).filter(Neighbourhood.city_id == city_obj.id).all()
    nb_list = []
    for n in neighbourhoods:
        nb_list.append({
            "name": n.name,
            "center_lat": n.center_lat,
            "center_lon": n.center_lon,
            "current_aqi": n.current_aqi,
            "population_density": n.population_density,
            "green_cover_pct": n.green_cover_pct,
            "distance_to_station_km": round(((n.center_lat - city_obj.latitude)**2 + (n.center_lon - city_obj.longitude)**2)**0.5 * 111, 2)
        })
        
    scored = compute_neighbourhood_equity(nb_list)
    return {
        "city": city_obj.name,
        "methodology": "Multidimensional Environmental Justice Matrix (0.35 Burden + 0.25 Monitoring Deficit + 0.20 Vulnerability + 0.20 Green Deficit)",
        "priority_neighbourhood": scored[0]["neighbourhood_name"] if scored else "N/A",
        "rankings": scored
    }
