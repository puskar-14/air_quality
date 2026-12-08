from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.entities import DigitalTwinScenario
from app.schemas.schemas import ScenarioSimulateRequest, ScenarioSimulateResponse
from app.services.scenario_engine import simulate_urban_intervention

router = APIRouter(prefix="/scenarios", tags=["What-If Pollution Simulator"])

@router.post("/simulate", response_model=ScenarioSimulateResponse)
def run_simulation(req: ScenarioSimulateRequest):
    """Run a non-linear what-if policy intervention scenario on PM2.5 and CPCB AQI."""
    result = simulate_urban_intervention(
        traffic_delta_pct=req.traffic_delta_pct,
        industrial_delta_pct=req.industrial_delta_pct,
        construction_delta_pct=req.construction_delta_pct,
        green_cover_delta_pct=req.green_cover_delta_pct,
        wind_speed_override=req.wind_speed_override,
        scenario_name=req.name
    )
    return result

@router.get("/saved")
def get_saved_scenarios(db: Session = Depends(get_db)):
    """Retrieve previously saved Digital Twin policy intervention scenarios."""
    scenarios = db.query(DigitalTwinScenario).order_by(DigitalTwinScenario.created_at.desc()).all()
    return scenarios
