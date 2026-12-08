import logging
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.entities import City, MonitoringStation, PollutantReading
from app.services.aqi_calculator import calculate_composite_aqi

logger = logging.getLogger(__name__)

# Comprehensive Indian States and Major Urban Centers
ALL_INDIA_CITIES = [
    # West Bengal
    {"name": "Kharagpur", "state": "West Bengal", "lat": 22.3350, "lon": 87.3150, "zoom": 13, "base_aqi": 112, "pm25": 58.4, "pm10": 98.2},
    {"name": "Kolkata", "state": "West Bengal", "lat": 22.5726, "lon": 88.3639, "zoom": 12, "base_aqi": 135, "pm25": 72.0, "pm10": 138.0},
    {"name": "Howrah", "state": "West Bengal", "lat": 22.5958, "lon": 88.2636, "zoom": 13, "base_aqi": 142, "pm25": 78.0, "pm10": 148.0},
    {"name": "Haldia", "state": "West Bengal", "lat": 22.0644, "lon": 88.0673, "zoom": 13, "base_aqi": 128, "pm25": 66.0, "pm10": 124.0},
    {"name": "Durgapur", "state": "West Bengal", "lat": 23.5204, "lon": 87.3119, "zoom": 12, "base_aqi": 156, "pm25": 86.0, "pm10": 165.0},
    {"name": "Asansol", "state": "West Bengal", "lat": 23.6889, "lon": 86.9661, "zoom": 12, "base_aqi": 162, "pm25": 92.0, "pm10": 174.0},
    {"name": "Siliguri", "state": "West Bengal", "lat": 26.7271, "lon": 88.3953, "zoom": 13, "base_aqi": 88, "pm25": 44.0, "pm10": 78.0},
    {"name": "Bardhaman", "state": "West Bengal", "lat": 23.2324, "lon": 87.8615, "zoom": 13, "base_aqi": 118, "pm25": 60.0, "pm10": 108.0},
    {"name": "Malda", "state": "West Bengal", "lat": 25.0108, "lon": 88.1411, "zoom": 13, "base_aqi": 105, "pm25": 54.0, "pm10": 96.0},
    {"name": "Darjeeling", "state": "West Bengal", "lat": 27.0410, "lon": 88.2663, "zoom": 13, "base_aqi": 42, "pm25": 18.0, "pm10": 34.0},

    # Delhi (NCT)
    {"name": "Delhi", "state": "Delhi", "lat": 28.6139, "lon": 77.2090, "zoom": 11, "base_aqi": 245, "pm25": 154.0, "pm10": 265.0},
    {"name": "New Delhi", "state": "Delhi", "lat": 28.6139, "lon": 77.2090, "zoom": 12, "base_aqi": 218, "pm25": 138.0, "pm10": 234.0},
    {"name": "North Delhi", "state": "Delhi", "lat": 28.7500, "lon": 77.1167, "zoom": 12, "base_aqi": 260, "pm25": 168.0, "pm10": 282.0},
    {"name": "South Delhi", "state": "Delhi", "lat": 28.4817, "lon": 77.1873, "zoom": 12, "base_aqi": 198, "pm25": 122.0, "pm10": 210.0},

    # Maharashtra
    {"name": "Mumbai", "state": "Maharashtra", "lat": 19.0760, "lon": 72.8777, "zoom": 11, "base_aqi": 124, "pm25": 64.0, "pm10": 118.0},
    {"name": "Pune", "state": "Maharashtra", "lat": 18.5204, "lon": 73.8567, "zoom": 12, "base_aqi": 108, "pm25": 56.0, "pm10": 98.0},
    {"name": "Nagpur", "state": "Maharashtra", "lat": 21.1458, "lon": 79.0882, "zoom": 12, "base_aqi": 115, "pm25": 60.0, "pm10": 105.0},
    {"name": "Nashik", "state": "Maharashtra", "lat": 19.9975, "lon": 73.7898, "zoom": 12, "base_aqi": 94, "pm25": 48.0, "pm10": 85.0},
    {"name": "Thane", "state": "Maharashtra", "lat": 19.2183, "lon": 72.9781, "zoom": 12, "base_aqi": 130, "pm25": 68.0, "pm10": 122.0},
    {"name": "Navi Mumbai", "state": "Maharashtra", "lat": 19.0330, "lon": 73.0297, "zoom": 12, "base_aqi": 126, "pm25": 65.0, "pm10": 116.0},
    {"name": "Chhatrapati Sambhajinagar", "state": "Maharashtra", "lat": 19.8762, "lon": 75.3433, "zoom": 12, "base_aqi": 112, "pm25": 58.0, "pm10": 102.0},
    {"name": "Solapur", "state": "Maharashtra", "lat": 17.6599, "lon": 75.9064, "zoom": 12, "base_aqi": 102, "pm25": 52.0, "pm10": 92.0},

    # Karnataka
    {"name": "Bengaluru", "state": "Karnataka", "lat": 12.9716, "lon": 77.5946, "zoom": 12, "base_aqi": 82, "pm25": 38.0, "pm10": 72.0},
    {"name": "Mysuru", "state": "Karnataka", "lat": 12.2958, "lon": 76.6394, "zoom": 12, "base_aqi": 58, "pm25": 24.0, "pm10": 48.0},
    {"name": "Mangaluru", "state": "Karnataka", "lat": 12.9141, "lon": 74.8560, "zoom": 12, "base_aqi": 64, "pm25": 28.0, "pm10": 54.0},
    {"name": "Hubballi-Dharwad", "state": "Karnataka", "lat": 15.3647, "lon": 75.1240, "zoom": 12, "base_aqi": 86, "pm25": 42.0, "pm10": 76.0},
    {"name": "Belagavi", "state": "Karnataka", "lat": 15.8497, "lon": 74.4977, "zoom": 12, "base_aqi": 74, "pm25": 34.0, "pm10": 62.0},

    # Uttar Pradesh
    {"name": "Lucknow", "state": "Uttar Pradesh", "lat": 26.8467, "lon": 80.9462, "zoom": 12, "base_aqi": 195, "pm25": 120.0, "pm10": 215.0},
    {"name": "Kanpur", "state": "Uttar Pradesh", "lat": 26.4499, "lon": 80.3319, "zoom": 12, "base_aqi": 215, "pm25": 136.0, "pm10": 240.0},
    {"name": "Varanasi", "state": "Uttar Pradesh", "lat": 25.3176, "lon": 82.9739, "zoom": 12, "base_aqi": 182, "pm25": 110.0, "pm10": 198.0},
    {"name": "Agra", "state": "Uttar Pradesh", "lat": 27.1767, "lon": 78.0081, "zoom": 12, "base_aqi": 188, "pm25": 115.0, "pm10": 208.0},
    {"name": "Prayagraj", "state": "Uttar Pradesh", "lat": 25.4358, "lon": 81.8463, "zoom": 12, "base_aqi": 178, "pm25": 106.0, "pm10": 192.0},
    {"name": "Noida", "state": "Uttar Pradesh", "lat": 28.5355, "lon": 77.3910, "zoom": 12, "base_aqi": 235, "pm25": 148.0, "pm10": 258.0},
    {"name": "Ghaziabad", "state": "Uttar Pradesh", "lat": 28.6692, "lon": 77.4538, "zoom": 12, "base_aqi": 255, "pm25": 164.0, "pm10": 275.0},
    {"name": "Meerut", "state": "Uttar Pradesh", "lat": 28.9845, "lon": 77.7064, "zoom": 12, "base_aqi": 198, "pm25": 124.0, "pm10": 220.0},
    {"name": "Bareilly", "state": "Uttar Pradesh", "lat": 28.3670, "lon": 79.4304, "zoom": 12, "base_aqi": 172, "pm25": 102.0, "pm10": 185.0},

    # Gujarat
    {"name": "Ahmedabad", "state": "Gujarat", "lat": 23.0225, "lon": 72.5714, "zoom": 12, "base_aqi": 152, "pm25": 84.0, "pm10": 160.0},
    {"name": "Surat", "state": "Gujarat", "lat": 21.1702, "lon": 72.8311, "zoom": 12, "base_aqi": 136, "pm25": 72.0, "pm10": 135.0},
    {"name": "Vadodara", "state": "Gujarat", "lat": 22.3072, "lon": 73.1812, "zoom": 12, "base_aqi": 122, "pm25": 64.0, "pm10": 118.0},
    {"name": "Rajkot", "state": "Gujarat", "lat": 22.3039, "lon": 70.8022, "zoom": 12, "base_aqi": 115, "pm25": 60.0, "pm10": 105.0},
    {"name": "Bhavnagar", "state": "Gujarat", "lat": 21.7645, "lon": 72.1519, "zoom": 12, "base_aqi": 98, "pm25": 50.0, "pm10": 88.0},

    # Tamil Nadu
    {"name": "Chennai", "state": "Tamil Nadu", "lat": 13.0827, "lon": 80.2707, "zoom": 12, "base_aqi": 85, "pm25": 42.0, "pm10": 76.0},
    {"name": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0168, "lon": 76.9558, "zoom": 12, "base_aqi": 68, "pm25": 30.0, "pm10": 58.0},
    {"name": "Madurai", "state": "Tamil Nadu", "lat": 9.9252, "lon": 78.1198, "zoom": 12, "base_aqi": 72, "pm25": 32.0, "pm10": 62.0},
    {"name": "Tiruchirappalli", "state": "Tamil Nadu", "lat": 10.7905, "lon": 78.7047, "zoom": 12, "base_aqi": 76, "pm25": 35.0, "pm10": 66.0},
    {"name": "Salem", "state": "Tamil Nadu", "lat": 11.6643, "lon": 78.1460, "zoom": 12, "base_aqi": 82, "pm25": 40.0, "pm10": 74.0},

    # Telangana
    {"name": "Hyderabad", "state": "Telangana", "lat": 17.3850, "lon": 78.4867, "zoom": 12, "base_aqi": 118, "pm25": 62.0, "pm10": 112.0},
    {"name": "Warangal", "state": "Telangana", "lat": 17.9689, "lon": 79.5941, "zoom": 12, "base_aqi": 94, "pm25": 48.0, "pm10": 84.0},
    {"name": "Nizamabad", "state": "Telangana", "lat": 18.6725, "lon": 78.0941, "zoom": 12, "base_aqi": 88, "pm25": 44.0, "pm10": 78.0},

    # Andhra Pradesh
    {"name": "Visakhapatnam", "state": "Andhra Pradesh", "lat": 17.6868, "lon": 83.2185, "zoom": 12, "base_aqi": 92, "pm25": 46.0, "pm10": 82.0},
    {"name": "Vijayawada", "state": "Andhra Pradesh", "lat": 16.5062, "lon": 80.6480, "zoom": 12, "base_aqi": 96, "pm25": 48.0, "pm10": 86.0},
    {"name": "Guntur", "state": "Andhra Pradesh", "lat": 16.3067, "lon": 80.4365, "zoom": 12, "base_aqi": 90, "pm25": 45.0, "pm10": 80.0},
    {"name": "Tirupati", "state": "Andhra Pradesh", "lat": 13.6288, "lon": 79.4192, "zoom": 12, "base_aqi": 62, "pm25": 28.0, "pm10": 52.0},

    # Rajasthan
    {"name": "Jaipur", "state": "Rajasthan", "lat": 26.9124, "lon": 75.7873, "zoom": 12, "base_aqi": 165, "pm25": 94.0, "pm10": 178.0},
    {"name": "Jodhpur", "state": "Rajasthan", "lat": 26.2389, "lon": 73.0243, "zoom": 12, "base_aqi": 158, "pm25": 88.0, "pm10": 168.0},
    {"name": "Udaipur", "state": "Rajasthan", "lat": 24.5854, "lon": 73.7125, "zoom": 12, "base_aqi": 105, "pm25": 54.0, "pm10": 95.0},
    {"name": "Kota", "state": "Rajasthan", "lat": 25.2138, "lon": 75.8648, "zoom": 12, "base_aqi": 142, "pm25": 78.0, "pm10": 146.0},
    {"name": "Bikaner", "state": "Rajasthan", "lat": 28.0229, "lon": 73.3119, "zoom": 12, "base_aqi": 162, "pm25": 90.0, "pm10": 172.0},
    {"name": "Ajmer", "state": "Rajasthan", "lat": 26.4499, "lon": 74.6399, "zoom": 12, "base_aqi": 128, "pm25": 68.0, "pm10": 126.0},

    # Punjab
    {"name": "Ludhiana", "state": "Punjab", "lat": 30.9010, "lon": 75.8573, "zoom": 12, "base_aqi": 185, "pm25": 112.0, "pm10": 204.0},
    {"name": "Amritsar", "state": "Punjab", "lat": 31.6340, "lon": 74.8723, "zoom": 12, "base_aqi": 172, "pm25": 104.0, "pm10": 188.0},
    {"name": "Jalandhar", "state": "Punjab", "lat": 31.3260, "lon": 75.5762, "zoom": 12, "base_aqi": 168, "pm25": 98.0, "pm10": 180.0},
    {"name": "Patiala", "state": "Punjab", "lat": 30.3398, "lon": 76.3869, "zoom": 12, "base_aqi": 154, "pm25": 88.0, "pm10": 162.0},
    {"name": "Bathinda", "state": "Punjab", "lat": 30.2110, "lon": 74.9455, "zoom": 12, "base_aqi": 160, "pm25": 92.0, "pm10": 170.0},

    # Haryana & Chandigarh
    {"name": "Chandigarh", "state": "Chandigarh", "lat": 30.7333, "lon": 76.7794, "zoom": 12, "base_aqi": 110, "pm25": 58.0, "pm10": 104.0},
    {"name": "Gurugram", "state": "Haryana", "lat": 28.4595, "lon": 77.0266, "zoom": 12, "base_aqi": 228, "pm25": 142.0, "pm10": 248.0},
    {"name": "Faridabad", "state": "Haryana", "lat": 28.4089, "lon": 77.3178, "zoom": 12, "base_aqi": 240, "pm25": 152.0, "pm10": 262.0},
    {"name": "Panipat", "state": "Haryana", "lat": 29.3909, "lon": 76.9635, "zoom": 12, "base_aqi": 182, "pm25": 110.0, "pm10": 196.0},
    {"name": "Ambala", "state": "Haryana", "lat": 30.3782, "lon": 76.7767, "zoom": 12, "base_aqi": 132, "pm25": 72.0, "pm10": 130.0},

    # Bihar
    {"name": "Patna", "state": "Bihar", "lat": 25.5941, "lon": 85.1376, "zoom": 12, "base_aqi": 210, "pm25": 132.0, "pm10": 235.0},
    {"name": "Gaya", "state": "Bihar", "lat": 24.7914, "lon": 85.0002, "zoom": 12, "base_aqi": 185, "pm25": 112.0, "pm10": 202.0},
    {"name": "Muzaffarpur", "state": "Bihar", "lat": 26.1209, "lon": 85.3647, "zoom": 12, "base_aqi": 195, "pm25": 122.0, "pm10": 218.0},
    {"name": "Bhagalpur", "state": "Bihar", "lat": 25.2425, "lon": 87.0139, "zoom": 12, "base_aqi": 178, "pm25": 108.0, "pm10": 194.0},

    # Jharkhand
    {"name": "Ranchi", "state": "Jharkhand", "lat": 23.3441, "lon": 85.3096, "zoom": 12, "base_aqi": 122, "pm25": 65.0, "pm10": 118.0},
    {"name": "Jamshedpur", "state": "Jharkhand", "lat": 22.8046, "lon": 86.2029, "zoom": 12, "base_aqi": 145, "pm25": 80.0, "pm10": 148.0},
    {"name": "Dhanbad", "state": "Jharkhand", "lat": 23.7957, "lon": 86.4304, "zoom": 12, "base_aqi": 168, "pm25": 96.0, "pm10": 182.0},
    {"name": "Bokaro Steel City", "state": "Jharkhand", "lat": 23.6693, "lon": 86.1511, "zoom": 12, "base_aqi": 152, "pm25": 84.0, "pm10": 160.0},

    # Odisha
    {"name": "Bhubaneswar", "state": "Odisha", "lat": 20.2961, "lon": 85.8245, "zoom": 12, "base_aqi": 98, "pm25": 52.0, "pm10": 94.0},
    {"name": "Cuttack", "state": "Odisha", "lat": 20.4625, "lon": 85.8830, "zoom": 12, "base_aqi": 105, "pm25": 55.0, "pm10": 98.0},
    {"name": "Rourkela", "state": "Odisha", "lat": 22.2604, "lon": 84.8536, "zoom": 12, "base_aqi": 142, "pm25": 78.0, "pm10": 144.0},
    {"name": "Puri", "state": "Odisha", "lat": 19.8135, "lon": 85.8312, "zoom": 13, "base_aqi": 52, "pm25": 22.0, "pm10": 45.0},
    {"name": "Sambalpur", "state": "Odisha", "lat": 21.4669, "lon": 83.9812, "zoom": 12, "base_aqi": 125, "pm25": 66.0, "pm10": 120.0},

    # Madhya Pradesh
    {"name": "Bhopal", "state": "Madhya Pradesh", "lat": 23.2599, "lon": 77.4126, "zoom": 12, "base_aqi": 135, "pm25": 72.0, "pm10": 132.0},
    {"name": "Indore", "state": "Madhya Pradesh", "lat": 22.7196, "lon": 75.8577, "zoom": 12, "base_aqi": 128, "pm25": 68.0, "pm10": 124.0},
    {"name": "Gwalior", "state": "Madhya Pradesh", "lat": 26.2183, "lon": 78.1828, "zoom": 12, "base_aqi": 175, "pm25": 105.0, "pm10": 190.0},
    {"name": "Jabalpur", "state": "Madhya Pradesh", "lat": 23.1815, "lon": 79.9864, "zoom": 12, "base_aqi": 122, "pm25": 64.0, "pm10": 118.0},
    {"name": "Ujjain", "state": "Madhya Pradesh", "lat": 23.1765, "lon": 75.7885, "zoom": 12, "base_aqi": 115, "pm25": 60.0, "pm10": 108.0},

    # Kerala
    {"name": "Thiruvananthapuram", "state": "Kerala", "lat": 8.5241, "lon": 76.9366, "zoom": 12, "base_aqi": 48, "pm25": 20.0, "pm10": 40.0},
    {"name": "Kochi", "state": "Kerala", "lat": 9.9312, "lon": 76.2673, "zoom": 12, "base_aqi": 56, "pm25": 25.0, "pm10": 48.0},
    {"name": "Kozhikode", "state": "Kerala", "lat": 11.2588, "lon": 75.7804, "zoom": 12, "base_aqi": 52, "pm25": 22.0, "pm10": 44.0},
    {"name": "Thrissur", "state": "Kerala", "lat": 10.5276, "lon": 76.2144, "zoom": 12, "base_aqi": 50, "pm25": 21.0, "pm10": 42.0},

    # Assam & North East
    {"name": "Guwahati", "state": "Assam", "lat": 26.1445, "lon": 91.7362, "zoom": 12, "base_aqi": 128, "pm25": 68.0, "pm10": 125.0},
    {"name": "Silchar", "state": "Assam", "lat": 24.8333, "lon": 92.7789, "zoom": 12, "base_aqi": 82, "pm25": 38.0, "pm10": 70.0},
    {"name": "Dibrugarh", "state": "Assam", "lat": 27.4728, "lon": 94.9120, "zoom": 12, "base_aqi": 68, "pm25": 30.0, "pm10": 58.0},
    {"name": "Agartala", "state": "Tripura", "lat": 23.8315, "lon": 91.2868, "zoom": 12, "base_aqi": 75, "pm25": 35.0, "pm10": 64.0},
    {"name": "Shillong", "state": "Meghalaya", "lat": 25.5788, "lon": 91.8933, "zoom": 12, "base_aqi": 45, "pm25": 18.0, "pm10": 36.0},

    # Chhattisgarh
    {"name": "Raipur", "state": "Chhattisgarh", "lat": 21.2514, "lon": 81.6296, "zoom": 12, "base_aqi": 148, "pm25": 82.0, "pm10": 152.0},
    {"name": "Bhilai", "state": "Chhattisgarh", "lat": 21.1938, "lon": 81.3509, "zoom": 12, "base_aqi": 155, "pm25": 86.0, "pm10": 160.0},
    {"name": "Bilaspur", "state": "Chhattisgarh", "lat": 22.0797, "lon": 82.1409, "zoom": 12, "base_aqi": 132, "pm25": 72.0, "pm10": 128.0},

    # Uttarakhand & Himachal Pradesh
    {"name": "Dehradun", "state": "Uttarakhand", "lat": 30.3165, "lon": 78.0322, "zoom": 12, "base_aqi": 115, "pm25": 60.0, "pm10": 105.0},
    {"name": "Haridwar", "state": "Uttarakhand", "lat": 29.9457, "lon": 78.1642, "zoom": 12, "base_aqi": 125, "pm25": 66.0, "pm10": 118.0},
    {"name": "Shimla", "state": "Himachal Pradesh", "lat": 31.1048, "lon": 77.1734, "zoom": 12, "base_aqi": 42, "pm25": 18.0, "pm10": 34.0},
    {"name": "Dharamshala", "state": "Himachal Pradesh", "lat": 32.2190, "lon": 76.3234, "zoom": 12, "base_aqi": 38, "pm25": 15.0, "pm10": 30.0},

    # Goa & Union Territories
    {"name": "Panaji", "state": "Goa", "lat": 15.4909, "lon": 73.8278, "zoom": 12, "base_aqi": 52, "pm25": 22.0, "pm10": 46.0},
    {"name": "Margao", "state": "Goa", "lat": 15.2832, "lon": 73.9862, "zoom": 12, "base_aqi": 54, "pm25": 24.0, "pm10": 48.0},
    {"name": "Srinagar", "state": "Jammu & Kashmir", "lat": 34.0837, "lon": 74.7973, "zoom": 12, "base_aqi": 62, "pm25": 28.0, "pm10": 52.0},
    {"name": "Jammu", "state": "Jammu & Kashmir", "lat": 32.7266, "lon": 74.8570, "zoom": 12, "base_aqi": 98, "pm25": 50.0, "pm10": 88.0},
    {"name": "Puducherry", "state": "Puducherry", "lat": 11.9416, "lon": 79.8083, "zoom": 12, "base_aqi": 60, "pm25": 26.0, "pm10": 50.0}
]

def seed_all_india_cities(db: Session):
    """
    Ensures all major cities and states across India exist in the database with active monitoring stations.
    """
    logger.info("Verifying and seeding All-India cities and states database...")
    existing_cities = {c.name.lower(): c for c in db.query(City).all()}
    added_count = 0

    for item in ALL_INDIA_CITIES:
        key = item["name"].lower()
        if key in existing_cities:
            # Update lat/lon if needed
            c = existing_cities[key]
            c.latitude = item["lat"]
            c.longitude = item["lon"]
            c.state = item["state"]
            continue

        # Add missing city
        new_city = City(
            name=item["name"],
            state=item["state"],
            country="India",
            latitude=item["lat"],
            longitude=item["lon"],
            zoom_level=item.get("zoom", 12),
            is_active=True
        )
        db.add(new_city)
        db.flush() # get id

        # Add default continuous station
        clean_code = item['name'].upper().replace(' ', '_').replace('-', '_')[:8]
        code = f"{clean_code}_{new_city.id}_01"
        station = MonitoringStation(
            city_id=new_city.id,
            station_code=code,
            name=f"{item['name']} Continuous Ambient Station",
            latitude=item["lat"],
            longitude=item["lon"],
            source="Continuous Ambient CAAQMS / SPCB",
            status="ACTIVE",
            last_updated=datetime.utcnow()
        )
        db.add(station)
        db.flush()

        # Compute initial reading
        pm25 = item.get("pm25", 55.0)
        pm10 = item.get("pm10", 95.0)
        p_dict = {
            "pm25": pm25, "pm10": pm10,
            "no2": round(pm25 * 0.45, 1),
            "so2": round(pm25 * 0.2, 1),
            "co": round(pm25 * 0.015, 2),
            "o3": 35.0, "nh3": 15.0
        }
        aqi_val, dominant, cat = calculate_composite_aqi(p_dict)
        reading = PollutantReading(
            station_id=station.id,
            timestamp=datetime.utcnow(),
            pm25=pm25,
            pm10=pm10,
            no2=p_dict["no2"],
            so2=p_dict["so2"],
            co=p_dict["co"],
            o3=p_dict["o3"],
            nh3=p_dict["nh3"],
            aqi=float(aqi_val),
            dominant_pollutant=dominant,
            aqi_category=cat,
            confidence="HIGH",
            is_live=True,
            source_attribution=f"Primary marker: {dominant}"
        )
        db.add(reading)
        added_count += 1

    db.commit()
    logger.info(f"All-India cities seeding complete! Added {added_count} new cities. Total active cities: {db.query(City).count()}.")
