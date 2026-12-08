from typing import Dict, Any, List
from app.services.aqi_calculator import calculate_sub_index, get_aqi_category

def simulate_urban_intervention(
    traffic_delta_pct: float,
    industrial_delta_pct: float,
    construction_delta_pct: float,
    green_cover_delta_pct: float,
    wind_speed_override: float = None,
    baseline_pm25: float = 88.5,
    baseline_pm10: float = 145.0,
    scenario_name: str = "Clean Mobility & EV Transition"
) -> Dict[str, Any]:
    """
    Simulates urban environmental interventions based on pollutant-level source apportionment fractions:
    - Traffic accounts for ~38% of PM2.5 in urban core
    - Road & construction dust accounts for ~24%
    - Industrial sources account for ~18%
    - Green cover uptake rate: ~0.15% PM reduction per +1% urban canopy increase
    """
    # Baseline calculations
    base_aqi_pm25 = calculate_sub_index("pm25", baseline_pm25) or baseline_pm25
    base_aqi_pm10 = calculate_sub_index("pm10", baseline_pm10) or baseline_pm10
    base_aqi = round(max(base_aqi_pm25, base_aqi_pm10), 1)
    base_cat, _ = get_aqi_category(base_aqi)

    # Fractional adjustments on PM2.5
    f_traffic = 0.38
    f_dust = 0.24
    f_ind = 0.18
    
    # Delta emissions impact on fine particulates (PM2.5)
    pm25_traffic_mod = baseline_pm25 * f_traffic * (traffic_delta_pct / 100.0)
    pm25_dust_mod = baseline_pm25 * f_dust * (construction_delta_pct / 100.0)
    pm25_ind_mod = baseline_pm25 * f_ind * (industrial_delta_pct / 100.0)
    # Biological deposition benefit from green canopy expansion
    pm25_green_mod = -baseline_pm25 * 0.002 * green_cover_delta_pct

    simulated_pm25 = max(8.0, baseline_pm25 + pm25_traffic_mod + pm25_dust_mod + pm25_ind_mod + pm25_green_mod)
    simulated_pm25 = round(simulated_pm25, 1)
    
    # Coarse particles (PM10) are even more sensitive to construction and road dust
    pm10_dust_mod = baseline_pm10 * 0.42 * (construction_delta_pct / 100.0)
    pm10_traffic_mod = baseline_pm10 * 0.25 * (traffic_delta_pct / 100.0)
    pm10_ind_mod = baseline_pm10 * 0.20 * (industrial_delta_pct / 100.0)
    simulated_pm10 = max(15.0, baseline_pm10 + pm10_dust_mod + pm10_traffic_mod + pm10_ind_mod + pm25_green_mod * 1.5)
    simulated_pm10 = round(simulated_pm10, 1)

    # Derive resulting AQI rigorously using CPCB sub-index breakpoints
    sim_aqi_pm25 = calculate_sub_index("pm25", simulated_pm25) or simulated_pm25
    sim_aqi_pm10 = calculate_sub_index("pm10", simulated_pm10) or simulated_pm10
    sim_aqi = round(max(sim_aqi_pm25, sim_aqi_pm10), 1)
    sim_cat, _ = get_aqi_category(sim_aqi)

    aqi_delta = round(sim_aqi - base_aqi, 1)
    pm25_pct_change = round(((simulated_pm25 - baseline_pm25) / baseline_pm25) * 100.0, 1)

    neighbourhood_impacts = [
        {"name": "IIT Kharagpur Main Campus", "baseline_aqi": base_aqi - 15, "simulated_aqi": max(25, round(sim_aqi - 15, 1)), "benefit": "High"},
        {"name": "Kharagpur Railway Junction", "baseline_aqi": base_aqi + 22, "simulated_aqi": max(30, round(sim_aqi + (traffic_delta_pct * 0.18), 1)), "benefit": "Critical"},
        {"name": "Golbazar Commercial Hub", "baseline_aqi": base_aqi + 14, "simulated_aqi": max(28, round(sim_aqi + (traffic_delta_pct * 0.14), 1)), "benefit": "Substantial"},
        {"name": "Nimpura Industrial Estate", "baseline_aqi": base_aqi + 35, "simulated_aqi": max(35, round(sim_aqi + (industrial_delta_pct * 0.32), 1)), "benefit": "Industrial Priority"},
        {"name": "Malancha Residential Zone", "baseline_aqi": base_aqi - 5, "simulated_aqi": max(25, round(sim_aqi - 5, 1)), "benefit": "Moderate"}
    ]

    assumptions = [
        "Pollutant concentration changes are modeled prior to non-linear CPCB sub-index mapping.",
        "Chemical mass balance source apportionment weights derived from regional baseline (CPCB/NEERI).",
        "Linear dry-deposition scaling applied for urban green foliage intercept.",
        "Meteorological boundary conditions held constant to isolate anthropogenic policy impact."
    ]

    rationale = (
        f"Under '{scenario_name}', particulate emissions respond to the policy adjustments: "
        f"PM2.5 shifts by {pm25_pct_change}% ({baseline_pm25} -> {simulated_pm25} µg/m³), "
        f"translating to an AQI transition from {base_aqi} ({base_cat}) to {sim_aqi} ({sim_cat})."
    )

    return {
        "name": scenario_name,
        "baseline_pm25": baseline_pm25,
        "simulated_pm25": simulated_pm25,
        "baseline_aqi": base_aqi,
        "simulated_aqi": sim_aqi,
        "pm25_pct_change": pm25_pct_change,
        "aqi_delta": aqi_delta,
        "baseline_category": base_cat,
        "simulated_category": sim_cat,
        "affected_population": 210000,
        "neighbourhood_impacts": neighbourhood_impacts,
        "model_assumptions": assumptions,
        "scientific_rationale": rationale
    }
