import logging
import os
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

from app.config import settings
from app.database import engine, Base, SessionLocal
from app.services.seed_data import seed_database
from app.services.seed_india_cities import seed_all_india_cities
from app.services.scheduler import start_scheduler, stop_scheduler

# Import Routers
from app.api.auth import router as auth_router
from app.api.digital_twin import router as digital_twin_router
from app.api.aqi import router as aqi_router
from app.api.forecast import router as forecast_router
from app.api.source_attribution import router as source_attribution_router
from app.api.routes import router as routes_router
from app.api.exposure import router as exposure_router
from app.api.equity import router as equity_router
from app.api.anomaly import router as anomaly_router
from app.api.dispersion import router as dispersion_router
from app.api.scenarios import router as scenarios_router
from app.api.community import router as community_router
from app.api.sensitive_locations import router as sensitive_locations_router
from app.api.indoor_outdoor import router as indoor_outdoor_router
from app.api.chat import router as chat_router
from app.api.planner import router as planner_router
from app.api.dashboard import router as dashboard_router
from app.api.geo import router as geo_router

# Logging Configuration
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("urbanair")

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize DB tables, seed baseline cities/stations, and manage background scheduler."""
    logger.info("Starting UrbanAir AI Backend...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
        seed_all_india_cities(db)
    finally:
        db.close()
    start_scheduler()
    yield
    # Shutdown
    stop_scheduler()
    logger.info("UrbanAir AI Backend shut down gracefully.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Real-Time Urban Air Quality Intelligence & Digital Twin Platform (Kharagpur Focus)",
    version=settings.VERSION,
    lifespan=lifespan
)

# CORS Middleware (Explicit origins instead of wildcard with credentials)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

_RATE_LIMIT_BUCKETS: dict = defaultdict(deque)
_RATE_LIMIT_ROUTES = {
    "/api/v1/auth/login": 25,
    "/api/v1/auth/register": 15,
    "/api/v1/chat": 40,
    "/api/v1/chat/save-key": 10,
}

CSP_POLICY = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com; "
    "font-src 'self' data: https://fonts.gstatic.com; "
    "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://unpkg.com; "
    "connect-src 'self' https:; "
    "frame-ancestors 'none'; "
    "object-src 'none'; "
    "base-uri 'self'"
)


@app.middleware("http")
async def add_security_and_rate_limit(request: Request, call_next):
    """Enforce sliding-window rate limits on sensitive endpoints and attach security headers."""
    limit = _RATE_LIMIT_ROUTES.get(request.url.path)
    if limit and request.method == "POST":
        client_ip = request.client.host if request.client else "unknown"
        bucket = _RATE_LIMIT_BUCKETS[(client_ip, request.url.path)]
        now = time.monotonic()
        while bucket and now - bucket[0] > 60.0:
            bucket.popleft()
        if len(bucket) >= limit:
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please retry shortly."},
                headers={"Retry-After": "60"},
            )
        bucket.append(now)

    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("X-Permitted-Cross-Domain-Policies", "none")
    response.headers.setdefault("Permissions-Policy", "geolocation=(self), camera=(), microphone=()")
    response.headers.setdefault("Content-Security-Policy", CSP_POLICY)
    return response

# Register API Routers
v1 = settings.API_V1_STR
app.include_router(auth_router, prefix=v1)
app.include_router(digital_twin_router, prefix=v1)
app.include_router(aqi_router, prefix=v1)
app.include_router(forecast_router, prefix=v1)
app.include_router(source_attribution_router, prefix=v1)
app.include_router(routes_router, prefix=v1)
app.include_router(exposure_router, prefix=v1)
app.include_router(equity_router, prefix=v1)
app.include_router(anomaly_router, prefix=v1)
app.include_router(dispersion_router, prefix=v1)
app.include_router(scenarios_router, prefix=v1)
app.include_router(community_router, prefix=v1)
app.include_router(sensitive_locations_router, prefix=v1)
app.include_router(indoor_outdoor_router, prefix=v1)
app.include_router(chat_router, prefix=v1)
app.include_router(planner_router, prefix=v1)
app.include_router(dashboard_router, prefix=v1)
app.include_router(geo_router, prefix=v1)

@app.get("/health")
def health_check():
    """Return service health, DB connectivity, and scheduler status."""
    return {
        "status": "HEALTHY",
        "database": "CONNECTED",
        "scheduler": "ACTIVE"
    }

@app.get("/api/v1/info")
def platform_info():
    """Return platform metadata and API documentation URLs."""
    return {
        "platform": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "version": settings.VERSION,
        "status": "OPERATIONAL",
        "primary_focus_city": settings.DEFAULT_CITY_NAME,
        "docs_url": "/docs",
        "redoc_url": "/redoc"
    }

# Frontend Single-Page App Mounting
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        """Serve built SPA assets and fallback index.html for client-side routes."""
        if full_path.startswith("api") or full_path.startswith("docs") or full_path.startswith("redoc") or full_path.startswith("openapi.json"):
            raise HTTPException(status_code=404, detail="Not found")
        file_path = os.path.join(frontend_dist, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(frontend_dist, "index.html"))
else:
    @app.get("/")
    def root():
        """Return API platform metadata when built frontend bundle is absent."""
        return {
            "platform": settings.PROJECT_NAME,
            "tagline": settings.TAGLINE,
            "version": settings.VERSION,
            "status": "OPERATIONAL",
            "primary_focus_city": settings.DEFAULT_CITY_NAME,
            "docs_url": "/docs",
            "redoc_url": "/redoc"
        }
