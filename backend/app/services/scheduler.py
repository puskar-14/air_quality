import logging
from apscheduler.schedulers.background import BackgroundScheduler
from datetime import datetime
from app.config import settings

logger = logging.getLogger(__name__)
scheduler = BackgroundScheduler()

def sync_environmental_telemetry():
    """Periodic task to synchronize weather, OpenAQ, and CPCB proxy caches."""
    try:
        logger.info(f"[{datetime.utcnow().isoformat()}] Running scheduled environmental synchronization task...")
        # Telemetry cache update logic
    except Exception as e:
        logger.error(f"Error in telemetry scheduler: {e}")

def start_scheduler():
    """Register periodic telemetry synchronization job and start the scheduler."""
    if not scheduler.running:
        scheduler.add_job(
            sync_environmental_telemetry,
            'interval',
            seconds=settings.DATA_REFRESH_INTERVAL_SECONDS,
            id='sync_telemetry'
        )
        scheduler.start()
        logger.info("Background environmental data sync scheduler started.")

def stop_scheduler():
    """Shut down background scheduler cleanly on application exit."""
    if scheduler.running:
        scheduler.shutdown()
