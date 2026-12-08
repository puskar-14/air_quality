import pytest
from fastapi.testclient import TestClient
import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.database import engine, Base, SessionLocal
from app.services.seed_data import seed_database
from app.services.aqi_calculator import calculate_composite_aqi, calculate_sub_index, get_aqi_category

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()

def test_health():
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "HEALTHY"

def test_root():
    with TestClient(app) as client:
        # Check API info
        info_resp = client.get("/api/v1/info")
        assert info_resp.status_code == 200
        assert info_resp.json()["primary_focus_city"] == "Kharagpur"

        # Check frontend serving
        root_resp = client.get("/")
        assert root_resp.status_code == 200

def test_cpcb_aqi_calculation():
    # Good range: PM2.5 = 25 -> AQI <= 50
    sub_pm25 = calculate_sub_index("pm25", 25.0)
    assert 0 <= sub_pm25 <= 50
    
    # Moderate: PM2.5 = 75 -> AQI between 101 and 200
    sub_mod = calculate_sub_index("pm25", 75.0)
    assert 101 <= sub_mod <= 200
    
    # Composite AQI
    readings = {"pm25": 75.0, "pm10": 120.0, "no2": 35.0}
    aqi, dominant, category = calculate_composite_aqi(readings)
    assert aqi > 100
    assert category in ["Moderate", "Satisfactory"]

def test_digital_twin_overview():
    with TestClient(app) as client:
        response = client.get("/api/v1/digital-twin/overview?city=Kharagpur")
        assert response.status_code == 200
        data = response.json()
        assert data["city"]["name"] == "Kharagpur"
        assert "stations" in data
        assert len(data["stations"]) >= 1
        assert "dispersion" in data

def test_forecast_endpoint():
    with TestClient(app) as client:
        response = client.get("/api/v1/forecast?city=Kharagpur")
        assert response.status_code == 200
        data = response.json()
        assert len(data["forecasts"]) == 4 # 6h, 12h, 24h, 48h
        assert "shap_contributions" in data["forecasts"][0]
        assert data["forecasts"][0]["horizon_hours"] == 6

def test_source_attribution_endpoint():
    with TestClient(app) as client:
        response = client.get("/api/v1/source-attribution?city=Kharagpur")
        assert response.status_code == 200
        data = response.json()
        assert "traffic_pct" in data
        assert "dominant_source" in data

def test_route_recommendation():
    with TestClient(app) as client:
        payload = {
            "origin_lat": 22.3149,
            "origin_lon": 87.3105,
            "dest_lat": 22.3400,
            "dest_lon": 87.3200,
            "mode": "walking"
        }
        response = client.post("/api/v1/routes/recommend", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert len(data["options"]) >= 2
        assert data["recommended_route_id"] == "green_exposure_minimized"

def test_equity_index():
    with TestClient(app) as client:
        response = client.get("/api/v1/equity?city=Kharagpur")
        assert response.status_code == 200
        data = response.json()
        assert "rankings" in data
        assert len(data["rankings"]) >= 1

def test_scenario_simulator():
    with TestClient(app) as client:
        payload = {
            "name": "EV Fleet Transition",
            "traffic_delta_pct": -30.0,
            "industrial_delta_pct": -15.0,
            "construction_delta_pct": -20.0,
            "green_cover_delta_pct": 25.0
        }
        response = client.post("/api/v1/scenarios/simulate", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["simulated_pm25"] < data["baseline_pm25"]
        assert data["aqi_delta"] < 0

def test_geo_search_and_inspect():
    with TestClient(app) as client:
        # Search for a location
        search_resp = client.get("/api/v1/geo/search?q=Kolkata")
        assert search_resp.status_code == 200
        results = search_resp.json()
        assert len(results) > 0
        assert "lat" in results[0]
        assert "lon" in results[0]

        # Inspect real-time AQI for coordinates
        inspect_resp = client.get(f"/api/v1/geo/inspect?lat={results[0]['lat']}&lon={results[0]['lon']}&name={results[0]['name']}")
        assert inspect_resp.status_code == 200
        inspect_data = inspect_resp.json()
        assert "aqi" in inspect_data
        assert "category" in inspect_data
        assert "pollutants" in inspect_data
