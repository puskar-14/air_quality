"""Urban air quality policy intervention and Digital Twin scenario engine."""

from typing import Dict, Any, List, Optional
from app.services.aqi_calculator import calculate_sub_index, get_aqi_category

MODEL_ASSUMPTIONS = [
    "Pollutant concentration changes are modeled prior to non-linear CPCB sub-index mapping.",
    "Chemical mass balance source apportionment weights derived from regional baseline (CPCB/NEERI).",
    "Linear dry-deposition scaling applied for urban green foliage intercept.",
    "Meteorological boundary conditions held constant to isolate anthropogenic policy impact.",
]


def _build_neighbourhood_impacts(
    base_aqi: float, sim_aqi: float, traffic_delta_pct: float, industrial_delta_pct: float
) -> List[Dict[str, Any]]:
    """Compute neighbourhood-level before/after AQI estimates for policy scenarios."""
    return [
        {"name": "IIT Kharagpur Main Campus", "baseline_aqi": base_aqi - 15, "simulated_aqi": max(25, round(sim_aqi - 15, 1)), "benefit": "High"},
        {"name": "Kharagpur Railway Junction", "baseline_aqi": base_aqi + 22, "simulated_aqi": max(30, round(sim_aqi + (traffic_delta_pct * 0.18), 1)), "benefit": "Critical"},
        {"name": "Golbazar Commercial Hub", "baseline_aqi": base_aqi + 14, "simulated_aqi": max(28, round(sim_aqi + (traffic_delta_pct * 0.14), 1)), "benefit": "Substantial"},
        {"name": "Nimpura Industrial Estate", "baseline_aqi": base_aqi + 35, "simulated_aqi": max(35, round(sim_aqi + (industrial_delta_pct * 0.32), 1)), "benefit": "Industrial Priority"},
        {"name": "Malancha Residential Zone", "baseline_aqi": base_aqi - 5, "simulated_aqi": max(25, round(sim_aqi - 5, 1)), "benefit": "Moderate"},
    ]


def simulate_urban_intervention(
    traffic_delta_pct: float,
    industrial_delta_pct: float,
    construction_delta_pct: float,
    green_cover_delta_pct: float,
    wind_speed_override: Optional[float] = None,
    baseline_pm25: float = 88.5,
    baseline_pm10: float = 145.0,
    scenario_name: str = "Clean Mobility & EV Transition",
) -> Dict[str, Any]:
    """Simulate policy deltas across transport, industry, dust, and urban canopy cover."""
    base_aqi = round(max(calculate_sub_index("pm25", baseline_pm25) or baseline_pm25, calculate_sub_index("pm10", baseline_pm10) or baseline_pm10), 1)
    base_cat, _ = get_aqi_category(base_aqi)

    pm25_green_mod = -baseline_pm25 * 0.002 * green_cover_delta_pct
    sim_pm25 = round(max(8.0, baseline_pm25 * (1.0 + 0.38 * traffic_delta_pct / 100.0 + 0.24 * construction_delta_pct / 100.0 + 0.18 * industrial_delta_pct / 100.0) + pm25_green_mod), 1)
    sim_pm10 = round(max(15.0, baseline_pm10 * (1.0 + 0.42 * construction_delta_pct / 100.0 + 0.25 * traffic_delta_pct / 100.0 + 0.20 * industrial_delta_pct / 100.0) + pm25_green_mod * 1.5), 1)

    sim_aqi = round(max(calculate_sub_index("pm25", sim_pm25) or sim_pm25, calculate_sub_index("pm10", sim_pm10) or sim_pm10), 1)
    sim_cat, _ = get_aqi_category(sim_aqi)
    pm25_pct_change = round(((sim_pm25 - baseline_pm25) / baseline_pm25) * 100.0, 1)

    return {
        "name": scenario_name,
        "baseline_pm25": baseline_pm25,
        "simulated_pm25": sim_pm25,
        "baseline_aqi": base_aqi,
        "simulated_aqi": sim_aqi,
        "pm25_pct_change": pm25_pct_change,
        "aqi_delta": round(sim_aqi - base_aqi, 1),
        "baseline_category": base_cat,
        "simulated_category": sim_cat,
        "affected_population": 210000,
        "neighbourhood_impacts": _build_neighbourhood_impacts(base_aqi, sim_aqi, traffic_delta_pct, industrial_delta_pct),
        "model_assumptions": MODEL_ASSUMPTIONS,
        "scientific_rationale": (
            f"Under '{scenario_name}', particulate emissions respond to the policy adjustments: "
            f"PM2.5 shifts by {pm25_pct_change}% ({baseline_pm25} -> {sim_pm25} µg/m³), "
            f"translating to an AQI transition from {base_aqi} ({base_cat}) to {sim_aqi} ({sim_cat})."
        ),
    }
