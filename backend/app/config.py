import os
import secrets
from pydantic import ConfigDict
from pydantic_settings import BaseSettings
from typing import Optional, List

class Settings(BaseSettings):
    PROJECT_NAME: str = "UrbanAir AI"
    TAGLINE: str = "Monitor. Predict. Investigate. Explain. Protect."
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Environment & Security
    SECRET_KEY: str = os.getenv("SECRET_KEY") or secrets.token_urlsafe(32)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    ALLOWED_ORIGINS: str = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000"
    )
    
    # Database Configuration (supports PostgreSQL and SQLite auto-fallback)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./urbanair.db")
    
    # External APIs
    OPEN_METEO_BASE_URL: str = "https://api.open-meteo.com/v1"
    OPENAQ_BASE_URL: str = "https://api.openaq.org/v2"
    OPENAQ_API_KEY: Optional[str] = os.getenv("OPENAQ_API_KEY", None)
    WAQI_API_TOKEN: Optional[str] = os.getenv("WAQI_API_TOKEN", None)
    GEMINI_API_KEY: Optional[str] = os.getenv("GEMINI_API_KEY", None)
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY", None)
    GROQ_API_KEY: Optional[str] = os.getenv("GROQ_API_KEY", None)
    OSRM_BASE_URL: str = os.getenv("OSRM_BASE_URL", "https://router.project-osrm.org")
    
    # Primary Focal City - Kharagpur, West Bengal, India
    DEFAULT_CITY_NAME: str = "Kharagpur"
    DEFAULT_CITY_LAT: float = 22.3350
    DEFAULT_CITY_LON: float = 87.3150
    
    # Data Refresh & Caching (seconds)
    DATA_REFRESH_INTERVAL_SECONDS: int = 1800  # 30 mins
    CACHE_EXPIRY_SECONDS: int = 900           # 15 mins

    @property
    def cors_origins(self) -> List[str]:
        """Parse comma-separated allowed CORS origin URLs into a clean list."""
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]

    model_config = ConfigDict(case_sensitive=True, env_file=".env", extra="ignore")

settings = Settings()
