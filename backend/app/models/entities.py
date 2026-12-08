from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100))
    role = Column(String(20), default="citizen")  # "citizen", "researcher", "admin"
    created_at = Column(DateTime, default=datetime.utcnow)
    
    reports = relationship("CitizenReport", back_populates="user")
    exposures = relationship("ExposureRecord", back_populates="user")
    indoor_readings = relationship("IndoorReading", back_populates="user")

class City(Base):
    __tablename__ = "cities"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    state = Column(String(100), default="West Bengal")
    country = Column(String(100), default="India")
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    zoom_level = Column(Integer, default=13)
    is_active = Column(Boolean, default=True)
    
    stations = relationship("MonitoringStation", back_populates="city")
    neighbourhoods = relationship("Neighbourhood", back_populates="city")
    sensitive_locations = relationship("SensitiveLocation", back_populates="city")

class MonitoringStation(Base):
    __tablename__ = "monitoring_stations"
    id = Column(Integer, primary_key=True, index=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False)
    station_code = Column(String(50), unique=True, index=True)
    name = Column(String(150), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    source = Column(String(50), default="CPCB")  # "CPCB", "OpenAQ", "WBPCB", "Virtual_Sensor"
    status = Column(String(20), default="ACTIVE")
    last_updated = Column(DateTime, default=datetime.utcnow)
    
    city = relationship("City", back_populates="stations")
    readings = relationship("PollutantReading", back_populates="station", cascade="all, delete-orphan")

class PollutantReading(Base):
    __tablename__ = "pollutant_readings"
    id = Column(Integer, primary_key=True, index=True)
    station_id = Column(Integer, ForeignKey("monitoring_stations.id"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    pm25 = Column(Float)
    pm10 = Column(Float)
    no2 = Column(Float)
    so2 = Column(Float)
    co = Column(Float)
    o3 = Column(Float)
    nh3 = Column(Float)
    aqi = Column(Float, index=True)
    dominant_pollutant = Column(String(20))
    aqi_category = Column(String(50))  # Good, Satisfactory, Moderate, Poor, Very Poor, Severe
    confidence = Column(String(20), default="HIGH")  # HIGH, MEDIUM, LOW
    is_live = Column(Boolean, default=True)
    source_attribution = Column(String(100))
    
    station = relationship("MonitoringStation", back_populates="readings")

class WeatherReading(Base):
    __tablename__ = "weather_readings"
    id = Column(Integer, primary_key=True, index=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    temperature = Column(Float)       # Celsius
    relative_humidity = Column(Float) # %
    wind_speed = Column(Float)        # km/h
    wind_direction = Column(Float)    # degrees (0-360)
    surface_pressure = Column(Float)  # hPa
    precipitation = Column(Float)     # mm
    weather_code = Column(Integer)
    condition_text = Column(String(50))
    source = Column(String(50), default="Open-Meteo")

class Neighbourhood(Base):
    __tablename__ = "neighbourhoods"
    id = Column(Integer, primary_key=True, index=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    center_lat = Column(Float, nullable=False)
    center_lon = Column(Float, nullable=False)
    population_density = Column(Float, default=12000.0) # people/sq km
    green_cover_pct = Column(Float, default=15.0)       # %
    industrial_proximity_km = Column(Float, default=4.5)
    road_density_km_per_sqkm = Column(Float, default=18.5)
    baseline_aqi = Column(Float, default=125.0)
    current_aqi = Column(Float, default=125.0)
    vulnerability_index = Column(Float, default=0.55)  # 0 to 1
    
    city = relationship("City", back_populates="neighbourhoods")
    equity_metrics = relationship("EquityMetric", back_populates="neighbourhood")

class ForecastResult(Base):
    __tablename__ = "forecast_results"
    id = Column(Integer, primary_key=True, index=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False, index=True)
    generated_at = Column(DateTime, default=datetime.utcnow, index=True)
    target_time = Column(DateTime, nullable=False, index=True)
    horizon_hours = Column(Integer, nullable=False) # 6, 12, 24, 48
    predicted_pm25 = Column(Float, nullable=False)
    predicted_pm10 = Column(Float)
    predicted_aqi = Column(Float, nullable=False)
    predicted_category = Column(String(50))
    uncertainty_lower = Column(Float)
    uncertainty_upper = Column(Float)
    confidence = Column(String(20), default="MEDIUM")
    shap_contributions = Column(JSON)  # { "temperature": +5.2, "wind_speed": -12.4, ... }
    model_type = Column(String(50), default="XGBoost + Random Forest Ensemble")

class AnomalyEvent(Base):
    __tablename__ = "anomaly_events"
    id = Column(Integer, primary_key=True, index=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False)
    station_name = Column(String(100))
    pollutant = Column(String(20), nullable=False)
    observed_value = Column(Float, nullable=False)
    baseline_value = Column(Float, nullable=False)
    anomaly_score = Column(Float, nullable=False) # -1.0 to 1.0 or Z-score
    severity = Column(String(20)) # LOW, MEDIUM, HIGH, CRITICAL
    anomaly_type = Column(String(50)) # "Spike", "Ratio_Distortion", "Sensor_Fault", "Local_Combustion"
    status = Column(String(20), default="ACTIVE")
    detected_at = Column(DateTime, default=datetime.utcnow, index=True)
    notes = Column(Text)

class SourceAttributionResult(Base):
    __tablename__ = "source_attribution_results"
    id = Column(Integer, primary_key=True, index=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    traffic_pct = Column(Float, default=38.0)
    road_dust_pct = Column(Float, default=24.0)
    industrial_pct = Column(Float, default=18.0)
    waste_biomass_pct = Column(Float, default=12.0)
    domestic_other_pct = Column(Float, default=8.0)
    dominant_source = Column(String(50), default="Vehicular Exhaust")
    meteorological_influence = Column(String(255))
    confidence = Column(String(20), default="HIGH")
    explanation = Column(Text)

class ExposureRecord(Base):
    __tablename__ = "exposure_records"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    date = Column(DateTime, default=datetime.utcnow, index=True)
    activity_type = Column(String(50)) # "Walking", "Cycling", "Jogging", "Commuting", "Indoor Work"
    duration_minutes = Column(Integer, nullable=False)
    location_name = Column(String(150))
    avg_pm25 = Column(Float, nullable=False)
    breathing_rate_factor = Column(Float, default=1.0) # 1.0 for rest, 2.5 for jogging
    estimated_dose_ug = Column(Float) # microgram inhaled proxy
    risk_level = Column(String(20))   # LOW, MODERATE, ELEVATED, HIGH
    
    user = relationship("User", back_populates="exposures")

class EquityMetric(Base):
    __tablename__ = "equity_metrics"
    id = Column(Integer, primary_key=True, index=True)
    neighbourhood_id = Column(Integer, ForeignKey("neighbourhoods.id"), nullable=False)
    equity_index = Column(Float, nullable=False) # 0 to 100 (higher = worse inequity)
    pollution_burden_score = Column(Float)
    monitoring_deficit_score = Column(Float)
    socio_vulnerability_score = Column(Float)
    green_deficit_score = Column(Float)
    rank = Column(Integer)
    action_priority = Column(String(50)) # URGENT, HIGH, MODERATE, LOW
    calculated_at = Column(DateTime, default=datetime.utcnow)
    
    neighbourhood = relationship("Neighbourhood", back_populates="equity_metrics")

class CitizenReport(Base):
    __tablename__ = "citizen_reports"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reporter_name = Column(String(100), default="Anonymous Citizen")
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    location_name = Column(String(150))
    incident_type = Column(String(50), nullable=False) # "Garbage Burning", "Construction Dust", "Industrial Smoke", "Traffic Congestion", "Other"
    description = Column(Text)
    image_url = Column(String(255))
    ai_classification = Column(String(100))
    ai_confidence = Column(Float)
    severity = Column(String(20), default="MEDIUM") # LOW, MEDIUM, HIGH, CRITICAL
    priority = Column(Integer, default=3) # 1 (highest) to 5
    status = Column(String(30), default="SUBMITTED") # SUBMITTED, INVESTIGATING, VERIFIED, RESOLVED, DISMISSED
    admin_notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="reports")

class DigitalTwinScenario(Base):
    __tablename__ = "digital_twin_scenarios"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    description = Column(Text)
    traffic_delta_pct = Column(Float, default=0.0)      # e.g. -30%
    industrial_delta_pct = Column(Float, default=0.0)   # e.g. -20%
    construction_delta_pct = Column(Float, default=0.0) # e.g. -50%
    green_cover_delta_pct = Column(Float, default=0.0)  # e.g. +25%
    baseline_aqi = Column(Float)
    simulated_aqi = Column(Float)
    pm25_delta = Column(Float)
    pm10_delta = Column(Float)
    affected_population = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

class SensitiveLocation(Base):
    __tablename__ = "sensitive_locations"
    id = Column(Integer, primary_key=True, index=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False)
    name = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False) # "School", "Hospital", "College", "Public Park", "Elderly Care"
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    current_aqi = Column(Float, default=110.0)
    current_category = Column(String(50), default="Moderate")
    advisory = Column(String(255))
    is_alert_active = Column(Boolean, default=False)
    
    city = relationship("City", back_populates="sensitive_locations")

class IndoorReading(Base):
    __tablename__ = "indoor_readings"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    room_name = Column(String(100), default="Living Room")
    pm25 = Column(Float, nullable=False)
    co2 = Column(Float, default=650.0)
    temperature = Column(Float, default=24.5)
    humidity = Column(Float, default=52.0)
    outdoor_pm25 = Column(Float)
    ventilation_recommendation = Column(String(100)) # "Keep Windows Closed & Run Purifier", "Ventilate Now"
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="indoor_readings")

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    module = Column(String(50), nullable=False)
    details = Column(JSON)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
