from typing import List, Dict, Any

def compute_neighbourhood_equity(neighbourhoods: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Computes multidimensional Air Quality Equity Index (AQEI) on a 0-100 scale:
    Higher score indicates higher environmental inequity & vulnerability.
    Formula:
    AQEI = 0.35 * PollutionBurden + 0.25 * MonitoringDeficit + 0.20 * SocioVulnerability + 0.20 * GreenDeficit
    """
    scored = []
    
    for n in neighbourhoods:
        # 1. Pollution Burden (0 to 100 based on AQI relative to clean air target of 50)
        aqi = n.get("current_aqi", 120.0)
        pollution_burden = min(100.0, max(0.0, (aqi / 250.0) * 100.0))
        
        # 2. Monitoring Deficit (distance from closest certified monitoring station)
        dist_km = n.get("distance_to_station_km", 4.2)
        monitoring_deficit = min(100.0, (dist_km / 8.0) * 100.0)
        
        # 3. Socio-Vulnerability (population density normalized)
        pop_density = n.get("population_density", 12000)
        socio_vuln = min(100.0, (pop_density / 22000.0) * 100.0)
        
        # 4. Green Deficit (inverse of green cover percentage)
        green_pct = n.get("green_cover_pct", 18.0)
        green_deficit = max(0.0, min(100.0, (1.0 - (green_pct / 45.0)) * 100.0))
        
        # Composite Equity Inequity Index
        aqei = round(
            0.35 * pollution_burden +
            0.25 * monitoring_deficit +
            0.20 * socio_vuln +
            0.20 * green_deficit,
            1
        )
        
        priority = "URGENT ACTION" if aqei >= 65 else ("HIGH PRIORITY" if aqei >= 50 else ("MODERATE" if aqei >= 35 else "SATISFACTORY"))
        
        scored.append({
            "neighbourhood_name": n["name"],
            "center_lat": n["center_lat"],
            "center_lon": n["center_lon"],
            "equity_index": aqei,
            "pollution_burden_score": round(pollution_burden, 1),
            "monitoring_deficit_score": round(monitoring_deficit, 1),
            "socio_vulnerability_score": round(socio_vuln, 1),
            "green_deficit_score": round(green_deficit, 1),
            "population_density": pop_density,
            "green_cover_pct": green_pct,
            "action_priority": priority,
            "recommendation": (
                f"Deploy supplementary low-cost sensor pod ({round(dist_km, 1)}km to reference station) "
                f"and establish buffer tree plantation along highway boundary."
                if aqei >= 50 else "Maintain routine surveillance; existing monitoring coverage adequate."
            )
        })
        
    # Sort descending by equity index (most vulnerable first)
    scored.sort(key=lambda x: x["equity_index"], reverse=True)
    for idx, item in enumerate(scored):
        item["rank"] = idx + 1
        
    return scored
