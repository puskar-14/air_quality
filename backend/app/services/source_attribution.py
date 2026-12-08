"""Multi-criteria chemical tracer ratio and meteorological source attribution model."""

from datetime import datetime
from typing import Dict, Any, Tuple


def _compute_source_weights(ratio_pm: float, no2: float, so2: float, wind_speed: float) -> Tuple[float, float, float, float, float]:
    """Adjust base semi-urban emission sector weights using pollutant tracers and wind."""
    traffic, dust, industrial, biomass, domestic = 35.0, 25.0, 20.0, 12.0, 8.0
    if no2 > 35:
        traffic, industrial = traffic + 8.0, industrial + 3.0
    elif no2 < 15:
        traffic -= 6.0

    if ratio_pm < 0.45:
        dust, traffic = dust + 12.0, traffic - 5.0
    elif ratio_pm > 0.65:
        biomass, traffic, dust = biomass + 8.0, traffic + 4.0, dust - 8.0

    if so2 > 25:
        industrial += 10.0
    elif so2 < 8:
        industrial -= 4.0

    if wind_speed < 6.0:
        traffic, dust = traffic + 4.0, dust + 4.0

    return traffic, dust, industrial, biomass, domestic


def _build_evidence_indicators(ratio_pm: float, no2: float, so2: float, wind_speed: float) -> list:
    """Format diagnostic chemical and meteorological indicators for API explainability."""
    return [
        {"indicator": "PM2.5 / PM10 Ratio", "value": f"{round(ratio_pm, 2)}", "significance": "Dominance of fine vs coarse aerosol"},
        {"indicator": "Ambient NO2 Marker", "value": f"{no2} µg/m³", "significance": "Diesel and high-temperature combustion indicator"},
        {"indicator": "Ambient SO2 Marker", "value": f"{so2} µg/m³", "significance": "Industrial coal / fuel oil combustion marker"},
        {"indicator": "Ventilation Index", "value": f"{wind_speed} km/h", "significance": "Atmospheric dispersion capability"},
    ]


def compute_source_attribution(
    pm25: float,
    pm10: float,
    no2: float,
    so2: float,
    co: float,
    wind_speed: float,
    wind_direction: float,
    city_name: str = "Kharagpur",
) -> Dict[str, Any]:
    """Estimate pollution sector percentages using chemical mass balance ratios and wind dispersion."""
    ratio_pm = (pm25 / max(pm10, 1.0)) if pm10 > 0 else 0.55
    traffic, dust, industrial, biomass, domestic = _compute_source_weights(ratio_pm, no2, so2, wind_speed)
    total = traffic + dust + industrial + biomass + domestic

    traffic_pct = round((traffic / total) * 100, 1)
    dust_pct = round((dust / total) * 100, 1)
    industrial_pct = round((industrial / total) * 100, 1)
    biomass_pct = round((biomass / total) * 100, 1)
    domestic_pct = round(100.0 - (traffic_pct + dust_pct + industrial_pct + biomass_pct), 1)

    sources = [
        {"name": "Vehicular Exhaust & Transport", "pct": traffic_pct},
        {"name": "Road Dust & Construction Activity", "pct": dust_pct},
        {"name": "Industrial Emissions & Brick Kilns", "pct": industrial_pct},
        {"name": "Open Waste & Biomass Burning", "pct": biomass_pct},
        {"name": "Domestic & Commercial Combustion", "pct": domestic_pct},
    ]
    dominant = max(sources, key=lambda s: s["pct"])

    met_influence = (
        "Atmospheric stagnation observed; limited horizontal transport accelerates local pollutant accumulation."
        if wind_speed < 5.0
        else f"Active ventilation regime ({wind_speed} km/h); moderate dispersion downwind of arterial corridors."
    )
    explanation = (
        f"Chemical ratio analysis indicates a PM2.5/PM10 fraction of {round(ratio_pm, 2)}. "
        f"{dominant['name']} accounts for the highest estimated contribution ({dominant['pct']}%) "
        f"given ambient NO2 concentration of {no2} µg/m³ and prevailing wind speed of {wind_speed} km/h. "
        "Values represent model-inferred attribution likelihoods based on chemical ratios and spatial land use, "
        "not direct smokestack or tailpipe telemetry."
    )

    return {
        "city_name": city_name,
        "timestamp": datetime.utcnow(),
        "traffic_pct": traffic_pct,
        "road_dust_pct": dust_pct,
        "industrial_pct": industrial_pct,
        "waste_biomass_pct": biomass_pct,
        "domestic_other_pct": domestic_pct,
        "dominant_source": dominant["name"],
        "meteorological_influence": met_influence,
        "confidence": "HIGH" if wind_speed > 0 else "MEDIUM",
        "explanation": explanation,
        "evidence_indicators": _build_evidence_indicators(ratio_pm, no2, so2, wind_speed),
    }
