from typing import Dict, Tuple, Optional

# CPCB India Standard Breakpoints: (B_lo, B_hi, I_lo, I_hi)
BREAKPOINTS = {
    "pm25": [
        (0, 30, 0, 50),
        (31, 60, 51, 100),
        (61, 90, 101, 200),
        (91, 120, 201, 300),
        (121, 250, 301, 400),
        (251, 500, 401, 500)
    ],
    "pm10": [
        (0, 50, 0, 50),
        (51, 100, 51, 100),
        (101, 250, 101, 200),
        (251, 350, 201, 300),
        (351, 430, 301, 400),
        (431, 600, 401, 500)
    ],
    "no2": [
        (0, 40, 0, 50),
        (41, 80, 51, 100),
        (81, 180, 101, 200),
        (181, 280, 201, 300),
        (281, 400, 301, 400),
        (401, 500, 401, 500)
    ],
    "so2": [
        (0, 40, 0, 50),
        (41, 80, 51, 100),
        (81, 380, 101, 200),
        (381, 800, 201, 300),
        (801, 1600, 301, 400),
        (1601, 2000, 401, 500)
    ],
    "co": [ # in mg/m3
        (0, 1.0, 0, 50),
        (1.1, 2.0, 51, 100),
        (2.1, 10.0, 101, 200),
        (10.1, 17.0, 201, 300),
        (17.1, 34.0, 301, 400),
        (34.1, 50.0, 401, 500)
    ],
    "o3": [
        (0, 50, 0, 50),
        (51, 100, 51, 100),
        (101, 168, 101, 200),
        (169, 208, 201, 300),
        (209, 748, 301, 400),
        (749, 1000, 401, 500)
    ],
    "nh3": [
        (0, 200, 0, 50),
        (201, 400, 51, 100),
        (401, 800, 101, 200),
        (801, 1200, 201, 300),
        (1201, 1800, 301, 400),
        (1801, 2400, 401, 500)
    ]
}

def calculate_sub_index(pollutant: str, concentration: float) -> Optional[float]:
    """Calculate sub-index for a specific pollutant using CPCB breakpoints."""
    if pollutant not in BREAKPOINTS or concentration is None or concentration < 0:
        return None
    
    ranges = BREAKPOINTS[pollutant]
    for b_lo, b_hi, i_lo, i_hi in ranges:
        if b_lo <= concentration <= b_hi:
            sub_index = ((i_hi - i_lo) / (b_hi - b_lo)) * (concentration - b_lo) + i_lo
            return round(sub_index, 1)
            
    # Handle concentrations exceeding upper bound
    last_b_lo, last_b_hi, last_i_lo, last_i_hi = ranges[-1]
    if concentration > last_b_hi:
        sub_index = ((last_i_hi - last_i_lo) / (last_b_hi - last_b_lo)) * (concentration - last_b_lo) + last_i_lo
        return min(500.0, round(sub_index, 1))
        
    return None

def get_aqi_category(aqi_val: float) -> Tuple[str, str]:
    """Return category name and hex color."""
    if aqi_val <= 50:
        return "Good", "#10b981"
    elif aqi_val <= 100:
        return "Satisfactory", "#84cc16"
    elif aqi_val <= 200:
        return "Moderate", "#f59e0b"
    elif aqi_val <= 300:
        return "Poor", "#f97316"
    elif aqi_val <= 400:
        return "Very Poor", "#ef4444"
    else:
        return "Severe", "#7f1d1d"

def calculate_composite_aqi(readings: Dict[str, Optional[float]]) -> Tuple[float, str, str]:
    """
    CPCB standard rule: AQI is the maximum of individual sub-indices,
    requiring at least 3 pollutants with at least one being PM2.5 or PM10.
    """
    sub_indices = {}
    for p, val in readings.items():
        if val is not None and p in BREAKPOINTS:
            idx = calculate_sub_index(p, val)
            if idx is not None:
                sub_indices[p] = idx
                
    if not sub_indices:
        return 0.0, "Unknown", "Unknown"
        
    dominant = max(sub_indices, key=sub_indices.get)
    max_aqi = sub_indices[dominant]
    category, _ = get_aqi_category(max_aqi)
    return round(max_aqi, 1), dominant.upper(), category
