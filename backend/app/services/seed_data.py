import logging
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models.entities import (
    User, City, MonitoringStation, PollutantReading, WeatherReading,
    Neighbourhood, SensitiveLocation, CitizenReport, DigitalTwinScenario
)
from app.utils.security import get_password_hash
from app.services.aqi_calculator import calculate_composite_aqi

logger = logging.getLogger(__name__)

def seed_database(db: Session):
    """Seed initial cities, stations, readings, neighbourhoods, and users if database is empty."""
    if db.query(City).count() > 0:
        return # Database already seeded

    logger.info("Initializing database with Kharagpur environmental intelligence baseline...")

    # 1. Default Users (Admin, Researcher, Citizen)
    users = [
        User(
            username="admin",
            email="admin@urbanair.ai",
            hashed_password=get_password_hash("admin123"),
            full_name="Municipal Environmental Administrator",
            role="admin"
        ),
        User(
            username="researcher",
            email="researcher@iitkgp.ac.in",
            hashed_password=get_password_hash("research123"),
            full_name="Dr. Environmental Researcher",
            role="researcher"
        ),
        User(
            username="citizen",
            email="citizen@kharagpur.org",
            hashed_password=get_password_hash("citizen123"),
            full_name="Aarav Sharma",
            role="citizen"
        )
    ]
    db.add_all(users)
    db.commit()

    # 2. Primary City: Kharagpur + Expandable cities
    kgp = City(
        name="Kharagpur",
        state="West Bengal",
        country="India",
        latitude=22.3350,
        longitude=87.3150,
        zoom_level=13,
        is_active=True
    )
    kolkata = City(
        name="Kolkata",
        state="West Bengal",
        country="India",
        latitude=22.5726,
        longitude=88.3639,
        zoom_level=12,
        is_active=True
    )
    delhi = City(
        name="Delhi",
        state="Delhi",
        country="India",
        latitude=28.6139,
        longitude=77.2090,
        zoom_level=11,
        is_active=True
    )
    db.add_all([kgp, kolkata, delhi])
    db.commit()

    # 3. Kharagpur Monitoring Stations
    stations = [
        MonitoringStation(
            city_id=kgp.id,
            station_code="KGP_IIT_01",
            name="IIT Kharagpur Main Campus (Continuous Ambient CAAQMS)",
            latitude=22.3149,
            longitude=87.3105,
            source="CPCB / WBPCB Reference Grade",
            status="ACTIVE",
            last_updated=datetime.utcnow()
        ),
        MonitoringStation(
            city_id=kgp.id,
            station_code="KGP_RLY_02",
            name="Kharagpur Railway Junction Station",
            latitude=22.3400,
            longitude=87.3200,
            source="WBPCB Urban Air Network",
            status="ACTIVE",
            last_updated=datetime.utcnow()
        ),
        MonitoringStation(
            city_id=kgp.id,
            station_code="KGP_NIMP_03",
            name="Nimpura Industrial Freight Corridor",
            latitude=22.3600,
            longitude=87.2750,
            source="State Pollution Control Board",
            status="ACTIVE",
            last_updated=datetime.utcnow()
        ),
        MonitoringStation(
            city_id=kgp.id,
            station_code="KGP_GOL_04",
            name="Golbazar Central Commercial Area",
            latitude=22.3380,
            longitude=87.3280,
            source="Municipal Sensor Pod",
            status="ACTIVE",
            last_updated=datetime.utcnow()
        )
    ]
    db.add_all(stations)
    db.commit()

    # 4. Realistic initial pollutant readings for each station
    readings_data = [
        {"pm25": 58.4, "pm10": 98.2, "no2": 26.5, "so2": 11.2, "co": 0.85, "o3": 34.0, "nh3": 18.0, "st": stations[0]}, # IIT Campus (cleaner)
        {"pm25": 112.5, "pm10": 184.0, "no2": 48.0, "so2": 19.5, "co": 1.80, "o3": 42.0, "nh3": 28.0, "st": stations[1]}, # Railway
        {"pm25": 138.0, "pm10": 242.0, "no2": 54.0, "so2": 32.0, "co": 2.10, "o3": 38.0, "nh3": 35.0, "st": stations[2]}, # Nimpura Industrial
        {"pm25": 94.0, "pm10": 156.0, "no2": 38.0, "so2": 14.0, "co": 1.45, "o3": 40.0, "nh3": 22.0, "st": stations[3]}   # Golbazar
    ]

    for item in readings_data:
        p_dict = {k: v for k, v in item.items() if k != "st"}
        aqi_val, dominant, cat = calculate_composite_aqi(p_dict)
        pr = PollutantReading(
            station_id=item["st"].id,
            timestamp=datetime.utcnow(),
            pm25=item["pm25"],
            pm10=item["pm10"],
            no2=item["no2"],
            so2=item["so2"],
            co=item["co"],
            o3=item["o3"],
            nh3=item["nh3"],
            aqi=aqi_val,
            dominant_pollutant=dominant,
            aqi_category=cat,
            confidence="HIGH",
            is_live=True,
            source_attribution=f"Primary marker: {dominant}"
        )
        db.add(pr)
    db.commit()

    # 5. Kharagpur Neighbourhoods for Digital Twin & Equity
    neighbourhoods = [
        Neighbourhood(
            city_id=kgp.id,
            name="IIT Kharagpur Campus & Hijli",
            center_lat=22.3149,
            center_lon=87.3105,
            population_density=6500.0,
            green_cover_pct=42.0,
            industrial_proximity_km=7.5,
            road_density_km_per_sqkm=8.2,
            baseline_aqi=85.0,
            current_aqi=88.0,
            vulnerability_index=0.28
        ),
        Neighbourhood(
            city_id=kgp.id,
            name="Kharagpur Railway Colony & Station",
            center_lat=22.3400,
            center_lon=87.3200,
            population_density=18500.0,
            green_cover_pct=14.0,
            industrial_proximity_km=3.8,
            road_density_km_per_sqkm=24.5,
            baseline_aqi=145.0,
            current_aqi=152.0,
            vulnerability_index=0.68
        ),
        Neighbourhood(
            city_id=kgp.id,
            name="Golbazar & Puratan Bazar",
            center_lat=22.3380,
            center_lon=87.3280,
            population_density=21000.0,
            green_cover_pct=8.5,
            industrial_proximity_km=4.2,
            road_density_km_per_sqkm=28.0,
            baseline_aqi=135.0,
            current_aqi=138.0,
            vulnerability_index=0.74
        ),
        Neighbourhood(
            city_id=kgp.id,
            name="Nimpura Industrial & Marshalling Yard",
            center_lat=22.3600,
            center_lon=87.2750,
            population_density=9800.0,
            green_cover_pct=11.0,
            industrial_proximity_km=0.8,
            road_density_km_per_sqkm=16.0,
            baseline_aqi=165.0,
            current_aqi=174.0,
            vulnerability_index=0.82
        ),
        Neighbourhood(
            city_id=kgp.id,
            name="Malancha & Inda Suburbs",
            center_lat=22.3520,
            center_lon=87.3050,
            population_density=14200.0,
            green_cover_pct=21.0,
            industrial_proximity_km=3.2,
            road_density_km_per_sqkm=19.2,
            baseline_aqi=110.0,
            current_aqi=114.0,
            vulnerability_index=0.52
        ),
        Neighbourhood(
            city_id=kgp.id,
            name="Kalaikunda Outer Belt",
            center_lat=22.3430,
            center_lon=87.2180,
            population_density=4200.0,
            green_cover_pct=36.0,
            industrial_proximity_km=5.0,
            road_density_km_per_sqkm=7.5,
            baseline_aqi=78.0,
            current_aqi=82.0,
            vulnerability_index=0.32
        )
    ]
    db.add_all(neighbourhoods)
    db.commit()

    # 6. Sensitive Locations in Kharagpur
    sensitive = [
        SensitiveLocation(
            city_id=kgp.id,
            name="B.C. Roy Technology Hospital (IIT Campus)",
            category="Hospital",
            latitude=22.3195,
            longitude=87.3060,
            current_aqi=86.0,
            current_category="Satisfactory",
            advisory="Ambient conditions acceptable for patient recovery ventilation.",
            is_alert_active=False
        ),
        SensitiveLocation(
            city_id=kgp.id,
            name="Kharagpur Sub-Divisional Hospital (Malancha)",
            category="Hospital",
            latitude=22.3485,
            longitude=87.3240,
            current_aqi=132.0,
            current_category="Moderate",
            advisory="Respiratory patients advised to remain in filtered indoor recovery wards.",
            is_alert_active=False
        ),
        SensitiveLocation(
            city_id=kgp.id,
            name="Kendriya Vidyalaya IIT Kharagpur",
            category="School",
            latitude=22.3120,
            longitude=87.3020,
            current_aqi=84.0,
            current_category="Satisfactory",
            advisory="Outdoor recess and physical sports cleared.",
            is_alert_active=False
        ),
        SensitiveLocation(
            city_id=kgp.id,
            name="Hijli High School (Near Railway Line)",
            category="School",
            latitude=22.3280,
            longitude=87.3150,
            current_aqi=148.0,
            current_category="Moderate",
            advisory="Limit intense outdoor athletic activities during afternoon freight peak.",
            is_alert_active=True
        ),
        SensitiveLocation(
            city_id=kgp.id,
            name="Nehru Museum Botanical Park",
            category="Public Park",
            latitude=22.3170,
            longitude=87.3090,
            current_aqi=76.0,
            current_category="Satisfactory",
            advisory="Excellent conditions for morning walks and recreation.",
            is_alert_active=False
        )
    ]
    db.add_all(sensitive)
    db.commit()

    # 7. Initial Verified Citizen Reports
    reports = [
        CitizenReport(
            reporter_name="Subhashish Roy",
            latitude=22.3412,
            longitude=87.3225,
            location_name="Near Kharagpur Railway Gate 4",
            incident_type="Construction Dust",
            description="Continuous road cutting and flyover pier excavation generating severe airborne dust clouds without water misting.",
            ai_classification="Dense Particulate / Construction Dust Plume",
            ai_confidence=0.89,
            severity="HIGH",
            priority=1,
            status="INVESTIGATING",
            admin_notes="Municipal inspection notice issued to road contractor for dust mitigation compliance."
        ),
        CitizenReport(
            reporter_name="Pooja Sen",
            latitude=22.3590,
            longitude=87.2780,
            location_name="Nimpura Industrial By-lane",
            incident_type="Garbage Burning",
            description="Open burning of mixed plastic and packaging waste adjacent to warehouse boundary.",
            ai_classification="Open Biomass / Garbage Burning Detected",
            ai_confidence=0.92,
            severity="HIGH",
            priority=2,
            status="VERIFIED",
            admin_notes="Rapid response team dispatched; fire doused. Fine levied under Solid Waste Management Bylaws."
        )
    ]
    db.add_all(reports)
    db.commit()

    # 8. Digital Twin Baseline Scenarios
    scenarios = [
        DigitalTwinScenario(
            name="Clean Mobility & Electric Bus Deployment (30% Traffic Reduction)",
            description="Simulates 30% reduction in arterial diesel transit combined with 20% increase in urban canopy.",
            traffic_delta_pct=-30.0,
            industrial_delta_pct=-10.0,
            construction_delta_pct=-20.0,
            green_cover_delta_pct=20.0,
            baseline_aqi=142.0,
            simulated_aqi=98.0,
            pm25_delta=-28.5,
            pm10_delta=-48.0,
            affected_population=185000
        )
    ]
    db.add_all(scenarios)
    db.commit()

    logger.info("Database seeding successfully completed!")
