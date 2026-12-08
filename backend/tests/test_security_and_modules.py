import os
import sys
import uuid
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.database import SessionLocal
from app.models.entities import User, IndoorReading
from app.config import settings
from app.utils.db_helpers import build_waqi_station_entry


def test_security_headers_and_cors():
    """Verify HTTP security headers and explicit CORS origins (no wildcard credentials)."""
    assert "*" not in settings.cors_origins
    with TestClient(app) as client:
        resp = client.get("/health", headers={"Origin": "http://localhost:5173"})
        assert resp.status_code == 200
        assert resp.headers.get("x-content-type-options") == "nosniff"
        assert resp.headers.get("x-frame-options") == "DENY"
        assert resp.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
        assert resp.headers.get("x-permitted-cross-domain-policies") == "none"
        assert resp.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_auth_privilege_escalation_prevented_and_jwt_flow():
    """Public registration must enforce role='citizen' even if admin role is requested."""
    unique = uuid.uuid4().hex[:8]
    username = f"sec_user_{unique}"
    email = f"{username}@example.com"
    db = SessionLocal()
    try:
        with TestClient(app) as client:
            unauth = client.get("/api/v1/auth/me")
            assert unauth.status_code == 401

            reg = client.post(
                "/api/v1/auth/register",
                json={
                    "username": username,
                    "email": email,
                    "password": "StrongPassword123",
                    "full_name": "Security Tester",
                    "role": "admin",
                },
            )
            assert reg.status_code == 200
            assert reg.json()["role"] == "citizen"

            login = client.post(
                "/api/v1/auth/login",
                json={"username": username, "password": "StrongPassword123"},
            )
            assert login.status_code == 200
            token = login.json()["access_token"]

            me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
            assert me.status_code == 200
            assert me.json()["username"] == username
            assert me.json()["role"] == "citizen"
    finally:
        u = db.query(User).filter(User.username == username).first()
        if u:
            db.delete(u)
            db.commit()
        db.close()


def test_exposure_crud_bounds_and_ownership():
    """Test exposure record validation, persistence, summary recalculation, and deletion."""
    with TestClient(app) as client:
        bad = client.post(
            "/api/v1/exposure/record",
            json={
                "activity_type": "Walking",
                "duration_minutes": 0,
                "location_name": "Park",
                "avg_pm25": -5,
            },
        )
        assert bad.status_code == 422

        created = client.post(
            "/api/v1/exposure/record",
            json={
                "activity_type": "Cycling",
                "duration_minutes": 45,
                "location_name": "Test Corridor",
                "avg_pm25": 60.0,
                "role": "citizen",
            },
        )
        assert created.status_code == 200
        rec = created.json()
        assert rec["estimated_dose_ug"] == 117.0

        summary = client.get("/api/v1/exposure/summary?role=citizen")
        assert summary.status_code == 200
        sdata = summary.json()
        assert any(r["id"] == rec["id"] for r in sdata["records"])
        assert len(sdata["weekly_trend"]) == 7

        deleted = client.delete(f"/api/v1/exposure/record/{rec['id']}")
        assert deleted.status_code == 200


def test_community_reports_validation_and_lifecycle():
    """Test invalid file upload rejection, status validation, and full report lifecycle."""
    with TestClient(app) as client:
        bad_file = client.post(
            "/api/v1/community/reports",
            data={
                "incident_type": "Garbage Burning",
                "location_name": "Kharagpur Test Gate",
                "latitude": "22.34",
                "longitude": "87.32",
                "description": "Invalid executable attachment test",
                "reporter_name": "Test",
            },
            files={"file": ("../evil.exe", b"MZ\x90\x00", "application/octet-stream")},
        )
        assert bad_file.status_code == 400

        created = client.post(
            "/api/v1/community/reports",
            data={
                "incident_type": "Construction Dust",
                "location_name": "Kharagpur Bypass",
                "latitude": "22.341",
                "longitude": "87.321",
                "description": "Dry particulate dust suspension observed",
                "reporter_name": "Automated Test",
            },
        )
        assert created.status_code == 200
        rid = created.json()["id"]

        bad_status = client.patch(f"/api/v1/community/reports/{rid}/status?status=HACKED")
        assert bad_status.status_code == 400

        updated = client.patch(
            f"/api/v1/community/reports/{rid}/status?status=VERIFIED&admin_notes=Confirmed"
        )
        assert updated.status_code == 200
        assert updated.json()["status"] == "VERIFIED"

        summary = client.get("/api/v1/community/summary")
        assert summary.status_code == 200
        assert summary.json()["total_reports"] >= 1

        deleted = client.delete(f"/api/v1/community/reports/{rid}")
        assert deleted.status_code == 200


def test_indoor_outdoor_persistence_and_bounds():
    """Verify indoor readings persist to DB and update ventilation recommendations."""
    db = SessionLocal()
    created_id = None
    try:
        with TestClient(app) as client:
            bad = client.post(
                "/api/v1/indoor-outdoor/record",
                json={"room_name": "Lab", "pm25": -10, "co2": 700},
            )
            assert bad.status_code == 422

            rec = client.post(
                "/api/v1/indoor-outdoor/record",
                json={
                    "room_name": "Test Study Room",
                    "pm25": 21.5,
                    "co2": 580.0,
                    "temperature": 24.0,
                    "humidity": 50.0,
                    "city": "Kharagpur",
                },
            )
            assert rec.status_code == 200
            created_id = rec.json()["id"]

            status = client.get("/api/v1/indoor-outdoor/status?city=Kharagpur")
            assert status.status_code == 200
            sdata = status.json()
            assert sdata["room_name"] == "Test Study Room"
            assert sdata["indoor_pm25"] == 21.5
            assert len(sdata["history"]) >= 1
    finally:
        if created_id:
            row = db.query(IndoorReading).filter(IndoorReading.id == created_id).first()
            if row:
                db.delete(row)
                db.commit()
        db.close()


def test_planner_chat_aqi_and_all_remaining_endpoints():
    """Verify Planner, AirSense AI chat & key injection guard, Live AQI, Dashboard, Anomalies, Dispersion, Sensitive Locations."""
    with TestClient(app) as client:
        for path in [
            "/api/v1/aqi/cities",
            "/api/v1/aqi/states",
            "/api/v1/aqi/live?city=Kharagpur",
            "/api/v1/aqi/india-overview",
            "/api/v1/dashboard/stats?city=Kharagpur",
            "/api/v1/anomalies?city=Kharagpur",
            "/api/v1/dispersion?city=Kharagpur",
            "/api/v1/sensitive-locations?city=Kharagpur",
            "/api/v1/chat/status",
        ]:
            resp = client.get(path)
            assert resp.status_code == 200, f"{path} failed with {resp.status_code}"

        # Save-key must require admin authentication and reject non-admin/injection payloads
        unauth_key = client.post(
            "/api/v1/chat/save-key",
            json={"provider": "gemini", "api_key": "AIzaSyTestDummyKey123456789"},
        )
        assert unauth_key.status_code == 401

        citizen_login = client.post(
            "/api/v1/auth/login",
            json={"username": "citizen", "password": "citizen123"},
        )
        assert citizen_login.status_code == 200
        citizen_token = citizen_login.json()["access_token"]
        forbidden_key = client.post(
            "/api/v1/chat/save-key",
            headers={"Authorization": f"Bearer {citizen_token}"},
            json={"provider": "gemini", "api_key": "AIzaSyTestDummyKey123456789"},
        )
        assert forbidden_key.status_code == 403

        admin_login = client.post(
            "/api/v1/auth/login",
            json={"username": "admin", "password": "admin123"},
        )
        assert admin_login.status_code == 200
        admin_token = admin_login.json()["access_token"]
        bad_key = client.post(
            "/api/v1/chat/save-key",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"provider": "gemini", "api_key": 'bad"\nINJECTED=true'},
        )
        assert bad_key.status_code == 400

        # Invalid geographic coordinates must be rejected with 422
        bad_route = client.post(
            "/api/v1/routes/recommend",
            json={"origin_lat": 120.0, "origin_lon": 87.3, "dest_lat": 22.3, "dest_lon": 87.3},
        )
        assert bad_route.status_code == 422

        # Shared WAQI formatting helper
        from types import SimpleNamespace
        waqi_item = build_waqi_station_entry(
            {"idx": 42, "aqi": 135, "dominentpol": "pm25", "city": {"name": "Test Station", "geo": [22.3, 87.3]}, "iaqi": {"pm25": {"v": 65.0}}},
            SimpleNamespace(latitude=22.335, longitude=87.315),
        )
        assert waqi_item["station_code"] == "WAQI_42"
        assert waqi_item["aqi"] == 135.0
        assert waqi_item["category"] == "Moderate"
        assert waqi_item["pm25"] == 65.0

        chat_resp = client.post(
            "/api/v1/chat",
            json={"query": "Explain temperature inversion", "city_name": "Kharagpur", "provider": "gemini"},
        )
        assert chat_resp.status_code == 200
        assert "inversion" in chat_resp.json()["response"].lower()

        act_resp = client.post(
            "/api/v1/planner/activity",
            json={"activity_type": "Jogging", "city": "Delhi"},
        )
        assert act_resp.status_code == 200
        assert len(act_resp.json()["hourly_slots"]) == 6

        evt_resp = client.post(
            "/api/v1/planner/event",
            json={
                "event_name": "Eco Run",
                "date_str": "2026-12-08",
                "start_hour": 7,
                "duration_hours": 3,
                "expected_attendees": 1200,
                "location": "Main Ground",
                "city": "Kharagpur",
            },
        )
        assert evt_resp.status_code == 200
        assert "suitability_verdict" in evt_resp.json()
