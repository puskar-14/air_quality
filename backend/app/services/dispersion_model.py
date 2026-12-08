import math
from typing import Dict, Any, List

def calculate_dispersion_vectors(
    origin_lat: float,
    origin_lon: float,
    wind_speed_kmh: float,
    wind_dir_deg: float,
    source_pm25: float
) -> Dict[str, Any]:
    """
    Gaussian Advection-Dispersion plume model estimate.
    Computes downwind plume centerline coordinates and estimated concentration dilution.
    Wind direction is the direction the wind blows *FROM*.
    Downwind movement direction = (wind_dir + 180) % 360.
    """
    downwind_deg = (wind_dir_deg + 180.0) % 360.0
    downwind_rad = math.radians(downwind_deg)
    
    # Speeds in m/s
    u = max(1.0, wind_speed_kmh / 3.6)
    
    # Plume trajectory points at 1km, 2.5km, 5km, 8km, 12km
    distances_km = [1.0, 2.5, 5.0, 8.0, 12.0]
    plume_points = []
    
    # Earth coordinates delta: ~111 km per latitude degree, ~111*cos(lat) for longitude
    lat_km = 111.0
    lon_km = 111.0 * math.cos(math.radians(origin_lat))
    
    for d in distances_km:
        d_lat = (d * math.cos(downwind_rad)) / lat_km
        d_lon = (d * math.sin(downwind_rad)) / lon_km
        pt_lat = round(origin_lat + d_lat, 5)
        pt_lon = round(origin_lon + d_lon, 5)
        
        # Dilution factor: concentration decays inversely with distance and ventilation speed
        # Atmospheric stability class D (neutral) representation
        sigma_y = 0.08 * (d * 1000) ** 0.89
        dilution = max(0.12, math.exp(-0.25 * d) / (1.0 + 0.15 * u))
        est_pm25 = round(source_pm25 * dilution, 1)
        
        plume_points.append({
            "distance_km": d,
            "lat": pt_lat,
            "lon": pt_lon,
            "estimated_pm25": est_pm25,
            "plume_width_meters": round(sigma_y * 2.15, 0),
            "travel_time_minutes": round((d * 1000 / u) / 60.0, 1)
        })

    return {
        "source_origin": {"lat": origin_lat, "lon": origin_lon},
        "wind_speed_kmh": wind_speed_kmh,
        "wind_from_direction_deg": wind_dir_deg,
        "advection_heading_deg": round(downwind_deg, 1),
        "dispersion_regime": "Active Downwind Transport" if wind_speed_kmh >= 8 else "Stagnant / Radial Accumulation",
        "plume_trajectory": plume_points,
        "model_disclaimer": "Estimated advection-dispersion movement indicator based on Gaussian plume approximations; not a full Eulerian photochemistry simulation."
    }
