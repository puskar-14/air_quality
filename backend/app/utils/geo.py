import math
from typing import Tuple, List

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great circle distance between two points on the earth in kilometers."""
    R = 6371.0 # Earth's radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def interpolate_line(p1: Tuple[float, float], p2: Tuple[float, float], num_points: int = 5) -> List[List[float]]:
    """Interpolate points between two coordinates [lat, lon]."""
    points = []
    for i in range(num_points + 1):
        f = i / float(num_points)
        lat = p1[0] + f * (p2[0] - p1[0])
        lon = p1[1] + f * (p2[1] - p1[1])
        points.append([round(lat, 5), round(lon, 5)])
    return points
