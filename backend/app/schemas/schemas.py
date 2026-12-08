from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime


# Auth Schemas
class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50, pattern=r"^[A-Za-z0-9_.-]+$")
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    full_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[str] = "citizen"


class UserLogin(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    password: str = Field(..., min_length=1, max_length=128)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    email: str
    full_name: Optional[str]
    role: str
    created_at: datetime


# City & Station Schemas
class CityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    state: str
    country: str
    latitude: float
    longitude: float
    zoom_level: int
    is_active: bool


class MonitoringStationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    station_code: str
    name: str
    latitude: float
    longitude: float
    source: str
    status: str
    last_updated: datetime
    current_aqi: Optional[float] = None
    dominant_pollutant: Optional[str] = None


# Pollutant & AQI Schemas
class PollutantReadingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    station_id: int
    timestamp: datetime
    pm25: Optional[float]
    pm10: Optional[float]
    no2: Optional[float]
    so2: Optional[float]
    co: Optional[float]
    o3: Optional[float]
    nh3: Optional[float]
    aqi: Optional[float]
    dominant_pollutant: Optional[str]
    aqi_category: Optional[str]
    confidence: Optional[str]
    is_live: bool
    source_attribution: Optional[str]


class WeatherReadingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    temperature: Optional[float]
    relative_humidity: Optional[float]
    wind_speed: Optional[float]
    wind_direction: Optional[float]
    surface_pressure: Optional[float]
    precipitation: Optional[float]
    condition_text: Optional[str]
    source: str
    timestamp: datetime


# Forecast & Explainable AI Schemas
class ForecastItem(BaseModel):
    horizon_hours: int
    target_time: datetime
    predicted_pm25: float
    predicted_pm10: Optional[float]
    predicted_aqi: float
    predicted_category: str
    uncertainty_lower: float
    uncertainty_upper: float
    confidence: str
    shap_contributions: Optional[Dict[str, float]] = None


class ForecastResponse(BaseModel):
    city_name: str
    model_name: str
    generated_at: datetime
    forecasts: List[ForecastItem]
    model_metrics: Dict[str, Any]
    feature_importances: List[Dict[str, Any]]


# Source Attribution Schema
class SourceAttributionOut(BaseModel):
    city_name: str
    timestamp: datetime
    traffic_pct: float
    road_dust_pct: float
    industrial_pct: float
    waste_biomass_pct: float
    domestic_other_pct: float
    dominant_source: str
    meteorological_influence: str
    confidence: str
    explanation: str
    evidence_indicators: List[Dict[str, Any]]


# Route Schemas
class RouteRequest(BaseModel):
    origin_lat: float = Field(..., ge=-90.0, le=90.0)
    origin_lon: float = Field(..., ge=-180.0, le=180.0)
    dest_lat: float = Field(..., ge=-90.0, le=90.0)
    dest_lon: float = Field(..., ge=-180.0, le=180.0)
    mode: str = Field(default="walking", max_length=20)
    max_detour_pct: Optional[float] = Field(default=25.0, ge=0.0, le=100.0)


class RouteOption(BaseModel):
    id: str
    name: str
    distance_km: float
    duration_minutes: float
    estimated_exposure_index: float
    exposure_comparison_pct: float
    exposure_level: str
    route_polyline: List[List[float]]
    cleanest_segment: str
    hotspot_warning: Optional[str] = None
    confidence: str = "HIGH"


class RouteResponse(BaseModel):
    origin: Dict[str, float]
    destination: Dict[str, float]
    mode: str
    recommended_route_id: str
    options: List[RouteOption]
    summary_advisory: str


# Exposure Tracker Schemas
class ExposureCreate(BaseModel):
    activity_type: str = Field(..., min_length=2, max_length=50)
    duration_minutes: int = Field(..., ge=1, le=1440)
    location_name: str = Field(..., min_length=2, max_length=150)
    avg_pm25: Optional[float] = Field(default=None, ge=0.0, le=2000.0)
    role: Optional[str] = Field(default="citizen", max_length=20)


class ExposureOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    date: datetime
    activity_type: str
    duration_minutes: int
    location_name: str
    avg_pm25: float
    estimated_dose_ug: float
    risk_level: str


# Equity Schemas
class EquityMetricOut(BaseModel):
    neighbourhood_name: str
    center_lat: float
    center_lon: float
    equity_index: float
    pollution_burden_score: float
    monitoring_deficit_score: float
    socio_vulnerability_score: float
    green_deficit_score: float
    population_density: float
    rank: int
    action_priority: str


# Anomaly Schemas
class AnomalyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    station_name: str
    pollutant: str
    observed_value: float
    baseline_value: float
    anomaly_score: float
    severity: str
    anomaly_type: str
    status: str
    detected_at: datetime
    notes: Optional[str]


# Citizen Report Schemas
class CitizenReportCreate(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    location_name: str = Field(..., min_length=2, max_length=150)
    incident_type: str = Field(..., min_length=2, max_length=50)
    description: str = Field(..., min_length=3, max_length=2000)
    image_url: Optional[str] = Field(default=None, max_length=255)
    reporter_name: Optional[str] = Field(default="Citizen Reporter", max_length=100)


class CitizenReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    reporter_name: str
    latitude: float
    longitude: float
    location_name: str
    incident_type: str
    description: Optional[str]
    image_url: Optional[str]
    ai_classification: Optional[str]
    ai_confidence: Optional[float]
    severity: str
    priority: int
    status: str
    admin_notes: Optional[str]
    created_at: datetime


# Scenario Simulator Schemas
class ScenarioSimulateRequest(BaseModel):
    name: str = Field(default="Hypothetical Scenario", max_length=150)
    traffic_delta_pct: float = Field(default=0.0, ge=-100.0, le=200.0)
    industrial_delta_pct: float = Field(default=0.0, ge=-100.0, le=200.0)
    construction_delta_pct: float = Field(default=0.0, ge=-100.0, le=200.0)
    green_cover_delta_pct: float = Field(default=0.0, ge=-100.0, le=200.0)
    wind_speed_override: Optional[float] = Field(default=None, ge=0.0, le=150.0)


class ScenarioSimulateResponse(BaseModel):
    name: str
    baseline_pm25: float
    simulated_pm25: float
    baseline_aqi: float
    simulated_aqi: float
    pm25_pct_change: float
    aqi_delta: float
    baseline_category: str
    simulated_category: str
    affected_population: int
    neighbourhood_impacts: List[Dict[str, Any]]
    model_assumptions: List[str]
    scientific_rationale: str


# Chat / Conversational AI Schemas
class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., max_length=4000)


class ChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    city_name: Optional[str] = Field(default="Kharagpur", max_length=100)
    conversation_history: Optional[List[ChatMessage]] = Field(default_factory=list)
    api_key: Optional[str] = Field(default=None, max_length=256)
    provider: Optional[str] = Field(default="auto", pattern="^(auto|gemini|openai|groq)$")


class ChatResponse(BaseModel):
    response: str
    data_sources: List[str]
    timestamp: datetime
    suggested_followups: List[str]
    chart_data: Optional[Dict[str, Any]] = None


# Planner Schemas
class OutdoorActivityPlanRequest(BaseModel):
    activity_type: str = Field(default="Jogging", max_length=50)
    target_date: Optional[str] = Field(default=None, max_length=32)
    preferred_time_window: Optional[str] = Field(default="morning", max_length=32)
    city: Optional[str] = Field(default="Kharagpur", max_length=100)


class ActivitySlot(BaseModel):
    time_str: str
    expected_aqi: float
    category: str
    suitability: str
    advisory: str
    pm25: float


class OutdoorActivityPlanResponse(BaseModel):
    activity_type: str
    target_date: str
    best_time_slot: str
    overall_advisory: str
    hourly_slots: List[ActivitySlot]
