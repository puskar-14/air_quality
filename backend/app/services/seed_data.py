"""Database initialization and baseline environmental data seeding for UrbanAir AI."""

import logging
import os
from datetime import datetime
from typing import List
from sqlalchemy.orm import Session
from app.models.entities import (
    User, City, MonitoringStation, PollutantReading,
    Neighbourhood, SensitiveLocation, CitizenReport, DigitalTwinScenario,
)
from app.utils.security import get_password_hash
from app.services.aqi_calculator import calculate_composite_aqi

logger = logging.getLogger(__name__)


def _seed_password(env_name: str, prefix: str) -> str:
    """Resolve seed password from environment variable or deterministic demo pattern."""
    return os.getenv(env_name) or f"{prefix}123"


def _seed_users(db: Session) -> None:
    """Create baseline admin, researcher, and citizen demo accounts."""
    specs = [
        ("admin", "admin@urbanair.ai", "SEED_ADMIN_PASSWORD", "admin", "Municipal Environmental Administrator", "admin"),
        ("researcher", "researcher@iitkgp.ac.in", "SEED_RESEARCHER_PASSWORD", "research", "Dr. Environmental Researcher", "researcher"),
        ("citizen", "citizen@kharagpur.org", "SEED_CITIZEN_PASSWORD", "citizen", "Aarav Sharma", "citizen"),
    ]
    users = [
        User(
            username=uname, email=email,
            hashed_password=get_password_hash(_seed_password(env_key, prefix)),
            full_name=full_name, role=role,
        )
        for uname, email, env_key, prefix, full_name, role in specs
    ]
    db.add_all(users)
    db.commit()


def _seed_cities(db: Session) -> City:
    """Seed initial focal cities and return primary city Kharagpur."""
    kgp = City(name="Kharagpur", state="West Bengal", country="India", latitude=22.3350, longitude=87.3150, zoom_level=13, is_active=True)
    kolkata = City(name="Kolkata", state="West Bengal", country="India", latitude=22.5726, longitude=88.3639, zoom_level=12, is_active=True)
    delhi = City(name="Delhi", state="Delhi", country="India", latitude=28.6139, longitude=77.2090, zoom_level=11, is_active=True)
    db.add_all([kgp, kolkata, delhi])
    db.commit()
    return kgp


def _seed_stations_and_readings(db: Session, city_id: int) -> None:
    """Create Kharagpur monitoring stations and initial CPCB pollutant readings."""
    station_specs = [
        ("KGP_IIT_01", "IIT Kharagpur Main Campus (Continuous Ambient CAAQMS)", 22.3149, 87.3105, "CPCB / WBPCB Reference Grade", (58.4, 98.2, 26.5, 11.2, 0.85, 34.0, 18.0)),
        ("KGP_RLY_02", "Kharagpur Railway Junction Station", 22.3400, 87.3200, "WBPCB Urban Air Network", (112.5, 184.0, 48.0, 19.5, 1.80, 42.0, 28.0)),
        ("KGP_NIMP_03", "Nimpura Industrial Freight Corridor", 22.3600, 87.2750, "State Pollution Control Board", (138.0, 242.0, 54.0, 32.0, 2.10, 38.0, 35.0)),
        ("KGP_GOL_04", "Golbazar Central Commercial Area", 22.3380, 87.3280, "Municipal Sensor Pod", (94.0, 156.0, 38.0, 14.0, 1.45, 40.0, 22.0)),
    ]
    now = datetime.utcnow()
    stations: List[MonitoringStation] = []
    for code, name, lat, lon, source, _ in station_specs:
        stations.append(MonitoringStation(city_id=city_id, station_code=code, name=name, latitude=lat, longitude=lon, source=source, status="ACTIVE", last_updated=now))
    db.add_all(stations)
    db.commit()

    keys = ("pm25", "pm10", "no2", "so2", "co", "o3", "nh3")
    for st, (_, _, _, _, _, vals) in zip(stations, station_specs):
        p_dict = dict(zip(keys, vals))
        aqi_val, dominant, cat = calculate_composite_aqi(p_dict)
        db.add(PollutantReading(
            station_id=st.id, timestamp=now, aqi=aqi_val, dominant_pollutant=dominant,
            aqi_category=cat, confidence="HIGH", is_live=True, source_attribution=f"Primary marker: {dominant}", **p_dict,
        ))
    db.commit()


def _seed_neighbourhoods(db: Session, city_id: int) -> None:
    """Seed baseline urban neighbourhoods for Digital Twin and equity modeling."""
    specs = [
        ("IIT Kharagpur Campus & Hijli", 22.3149, 87.3105, 6500.0, 42.0, 7.5, 8.2, 85.0, 88.0, 0.28),
        ("Kharagpur Railway Colony & Station", 22.3400, 87.3200, 18500.0, 14.0, 3.8, 24.5, 145.0, 152.0, 0.68),
        ("Golbazar & Puratan Bazar", 22.3380, 87.3280, 21000.0, 8.5, 4.2, 28.0, 135.0, 138.0, 0.74),
        ("Nimpura Industrial & Marshalling Yard", 22.3600, 87.2750, 9800.0, 11.0, 0.8, 16.0, 165.0, 174.0, 0.82),
        ("Malancha & Inda Suburbs", 22.3520, 87.3050, 14200.0, 21.0, 3.2, 19.2, 110.0, 114.0, 0.52),
        ("Kalaikunda Outer Belt", 22.3430, 87.2180, 4200.0, 36.0, 5.0, 7.5, 78.0, 82.0, 0.32),
    ]
    rows = [
        Neighbourhood(
            city_id=city_id, name=name, center_lat=lat, center_lon=lon,
            population_density=pop, green_cover_pct=green, industrial_proximity_km=ind_km,
            road_density_km_per_sqkm=road, baseline_aqi=base_aqi, current_aqi=curr_aqi, vulnerability_index=vuln,
        )
        for name, lat, lon, pop, green, ind_km, road, base_aqi, curr_aqi, vuln in specs
    ]
    db.add_all(rows)
    db.commit()


def _seed_sensitive_locations(db: Session, city_id: int) -> None:
    """Seed sensitive schools, hospitals, and parks for Kharagpur."""
    specs = [
        ("B.C. Roy Technology Hospital (IIT Campus)", "Hospital", 22.3195, 87.3060, 86.0, "Satisfactory", "Ambient conditions acceptable for patient recovery ventilation.", False),
        ("Kharagpur Sub-Divisional Hospital (Malancha)", "Hospital", 22.3485, 87.3240, 132.0, "Moderate", "Respiratory patients advised to remain in filtered indoor recovery wards.", False),
        ("Kendriya Vidyalaya IIT Kharagpur", "School", 22.3120, 87.3020, 84.0, "Satisfactory", "Outdoor recess and physical sports cleared.", False),
        ("Hijli High School (Near Railway Line)", "School", 22.3280, 87.3150, 148.0, "Moderate", "Limit intense outdoor athletic activities during afternoon freight peak.", True),
        ("Nehru Museum Botanical Park", "Public Park", 22.3170, 87.3090, 76.0, "Satisfactory", "Excellent conditions for morning walks and recreation.", False),
    ]
    db.add_all([
        SensitiveLocation(
            city_id=city_id, name=name, category=cat, latitude=lat, longitude=lon,
            current_aqi=aqi, current_category=aqi_cat, advisory=advisory, is_alert_active=alert,
        )
        for name, cat, lat, lon, aqi, aqi_cat, advisory, alert in specs
    ])
    db.commit()


def _seed_reports_and_scenarios(db: Session) -> None:
    """Seed initial verified citizen reports and baseline digital twin scenario."""
    reports = [
        CitizenReport(
            reporter_name="Subhashish Roy", latitude=22.3412, longitude=87.3225,
            location_name="Near Kharagpur Railway Gate 4", incident_type="Construction Dust",
            description="Continuous road cutting and flyover pier excavation generating severe airborne dust clouds without water misting.",
            ai_classification="Dense Particulate / Construction Dust Plume", ai_confidence=0.89,
            severity="HIGH", priority=1, status="INVESTIGATING",
            admin_notes="Municipal inspection notice issued to road contractor for dust mitigation compliance.",
        ),
        CitizenReport(
            reporter_name="Pooja Sen", latitude=22.3590, longitude=87.2780,
            location_name="Nimpura Industrial By-lane", incident_type="Garbage Burning",
            description="Open burning of mixed plastic and packaging waste adjacent to warehouse boundary.",
            ai_classification="Open Biomass / Garbage Burning Detected", ai_confidence=0.92,
            severity="HIGH", priority=2, status="VERIFIED",
            admin_notes="Rapid response team dispatched; fire doused. Fine levied under Solid Waste Management Bylaws.",
        ),
    ]
    scenarios = [
        DigitalTwinScenario(
            name="Clean Mobility & Electric Bus Deployment (30% Traffic Reduction)",
            description="Simulates 30% reduction in arterial diesel transit combined with 20% increase in urban canopy.",
            traffic_delta_pct=-30.0, industrial_delta_pct=-10.0, construction_delta_pct=-20.0,
            green_cover_delta_pct=20.0, baseline_aqi=142.0, simulated_aqi=98.0,
            pm25_delta=-28.5, pm10_delta=-48.0, affected_population=185000,
        )
    ]
    db.add_all(reports + scenarios)
    db.commit()


def seed_database(db: Session) -> None:
    """Seed initial cities, stations, readings, neighbourhoods, and users if database is empty."""
    if db.query(City).count() > 0:
        return
    logger.info("Initializing database with Kharagpur environmental intelligence baseline...")
    _seed_users(db)
    kgp = _seed_cities(db)
    _seed_stations_and_readings(db, kgp.id)
    _seed_neighbourhoods(db, kgp.id)
    _seed_sensitive_locations(db, kgp.id)
    _seed_reports_and_scenarios(db)
    logger.info("Database seeding successfully completed!")
