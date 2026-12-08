from fastapi import APIRouter
from app.schemas.schemas import RouteRequest, RouteResponse
from app.services.route_optimizer import optimize_exposure_routes

router = APIRouter(prefix="/routes", tags=["Exposure-Aware Route Recommendation"])

@router.post("/recommend", response_model=RouteResponse)
def get_route_recommendation(req: RouteRequest):
    """Compare arterial, balanced, and green low-exposure travel routes between coordinates."""
    result = optimize_exposure_routes(
        origin_lat=req.origin_lat,
        origin_lon=req.origin_lon,
        dest_lat=req.dest_lat,
        dest_lon=req.dest_lon,
        mode=req.mode,
        max_detour_pct=req.max_detour_pct or 25.0
    )
    return result
