import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.utils.config import settings
from app.database.session import engine, Base, SessionLocal
from app.api import auth, profile, jobs, applications, telegram_notifications, analytics
from app.scheduler.scheduler import start_scheduler, stop_scheduler
from app.services.job_service import JobCollectionManager

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("ai_job_alert")

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="AI Job Alert & Personalized Recommendation Agent REST API with Hybrid Semantic Matching & Telegram Alerts",
    version="1.0.0"
)

# Enable CORS for frontend development and production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
api_prefix = settings.API_V1_STR
app.include_router(auth.router, prefix=api_prefix)
app.include_router(profile.router, prefix=api_prefix)
app.include_router(jobs.router, prefix=api_prefix)
app.include_router(applications.router, prefix=api_prefix)
app.include_router(telegram_notifications.router, prefix=api_prefix)
app.include_router(analytics.router, prefix=api_prefix)

@app.on_event("startup")
def startup_event():
    logger.info("Initializing AI Job Alert Agent...")
    # Seed sample jobs if table is empty
    db = SessionLocal()
    try:
        from app.models import Job
        job_count = db.query(Job).count()
        if job_count == 0:
            logger.info("Database empty. Seeding initial job postings...")
            collector = JobCollectionManager()
            collector.collect_all_jobs(db)
    finally:
        db.close()
    
    # Start scheduler for background job collection & daily alerts
    try:
        start_scheduler()
    except Exception as e:
        logger.warning(f"Scheduler startup notice: {e}")

@app.on_event("shutdown")
def shutdown_event():
    stop_scheduler()

@app.get("/")
def root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "docs": "/docs",
        "health": "ok"
    }
