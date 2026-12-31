import os
import logging
from sqlalchemy import text
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

from backend.app.database.session import engine, Base, SessionLocal, check_db_connection
from backend.app.models.models import AdminUser, MembershipPlan, InvoiceSequence, AppSetting
from backend.app.auth.security import hash_password
from backend.app.services.invoice_service import get_or_create_sequence
from backend.app.api.auth import router as auth_router
from backend.app.api.coaches import router as coaches_router
from backend.app.api.members import router as members_router
from backend.app.api.memberships import router as memberships_router
from backend.app.api.billing import router as billing_router
from backend.app.api.invoice_settings import router as invoice_settings_router
from backend.app.api.branding import router as branding_router
from backend.app.api.ocr import router as ocr_router
from backend.app.api.dashboard import router as dashboard_router

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("battle_fitness")

def init_permanent_admins_and_defaults():
    """Initializes tables, permanent admins, default plans, and invoice sequence safely."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Safely migrate existing members table
    with engine.begin() as conn:
        conn.execute(text("""
            ALTER TABLE members
            ADD COLUMN IF NOT EXISTS is_active
            BOOLEAN NOT NULL DEFAULT TRUE
        """))

        conn.execute(text("""
            ALTER TABLE members
            ADD COLUMN IF NOT EXISTS is_archived
            BOOLEAN NOT NULL DEFAULT FALSE
        """))

        conn.execute(text("""
            ALTER TABLE members
            ADD COLUMN IF NOT EXISTS archived_at
            TIMESTAMP NULL
        """))

    logger.info("Members database migrations checked successfully")
    
    # Safely migrate existing memberships table
    with engine.begin() as conn:
        conn.execute(text("""
            ALTER TABLE memberships
            ADD COLUMN IF NOT EXISTS paused_at DATE
        """))

        conn.execute(text("""
            ALTER TABLE memberships
            ADD COLUMN IF NOT EXISTS pause_reason TEXT
        """))

        conn.execute(text("""
            ALTER TABLE memberships
            ADD COLUMN IF NOT EXISTS resumed_at DATE
        """))

        conn.execute(text("""
            ALTER TABLE memberships
            ADD COLUMN IF NOT EXISTS total_paused_days
            INTEGER NOT NULL DEFAULT 0
        """))

    logger.info("Membership database migrations checked successfully")

    

    try:
        # 1. Gym Owner: ManiMaran
        owner = db.query(AdminUser).filter(AdminUser.username == "battle.owner").first()
        if not owner:
            owner = AdminUser(
                full_name="ManiMaran",
                username="battle.owner",
                hashed_password=hash_password("BattleOwner@2026"),
                role="Owner",
                access_level="Full Access",
                is_active=True,
                must_change_password=True
            )
            db.add(owner)
            logger.info("Initialized permanent Admin: ManiMaran (battle.owner)")

        # 2. Creator & System Administrator: Dharunprasath
        creator = db.query(AdminUser).filter(AdminUser.username == "battle.creator").first()
        if not creator:
            creator = AdminUser(
                full_name="Dharunprasath",
                username="battle.creator",
                hashed_password=hash_password("BattleCreator@2026"),
                role="System Administrator",
                access_level="Full System Administration",
                is_active=True,
                must_change_password=True
            )
            db.add(creator)
            logger.info("Initialized permanent Admin: Dharunprasath (battle.creator)")

        # 3. Default Membership Plans
        if db.query(MembershipPlan).count() == 0:
            default_plans = [
                MembershipPlan(name="1 Month General", duration_months=1, duration_days=30, fee=1000.0, description="Full Gym Access & Standard Workout", is_active=True),
                MembershipPlan(name="1 Month General + Cardio", duration_months=1, duration_days=30, fee=1500.0, description="Gym Access + Dedicated Cardio Zone", is_active=True),
                MembershipPlan(name="Personal Training", duration_months=1, duration_days=30, fee=2500.0, description="1-on-1 Dedicated Coach & Custom Diet", is_active=True),
            ]
            db.add_all(default_plans)
            logger.info("Initialized default membership plans (General, Cardio, PT)")

        # 4. Default Invoice Sequence
        get_or_create_sequence(db)

        db.commit()
    except Exception as e:
        logger.error(f"Error during backend startup initialization: {e}")
        db.rollback()
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting BATTLE FITNESS Backend Server...")
    init_permanent_admins_and_defaults()
    yield
    logger.info("Shutting down BATTLE FITNESS Backend Server...")

app = FastAPI(
    title="BATTLE FITNESS API",
    description="Backend API for BATTLE FITNESS — AI-Powered Gym Management, Membership Database, Billing & Automation System (Kilvelur, Tamil Nadu)",
    version="2.0.0",
    lifespan=lifespan
)

# CORS configuration
raw_cors = os.getenv("CORS_ORIGINS", "")
allowed_origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
    "https://*.pages.dev"
]
if raw_cors:
    allowed_origins.extend([origin.strip() for origin in raw_cors.split(",") if origin.strip()])

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if "*" not in allowed_origins else ["*"],
    allow_origin_regex=r"https://.*\.pages\.dev" if "*" not in allowed_origins else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Uploads directory
uploads_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# Health check route
@app.get("/health")
def health_check():
    db_ok = check_db_connection()
    return {
        "status": "healthy" if db_ok else "degraded",
        "database": "connected" if db_ok else "disconnected",
        "service": "BATTLE FITNESS API",
        "gym_location": "Kilvelur, Tamil Nadu, India",
        "version": "2.0.0"
    }

# Register API Routers
app.include_router(auth_router)
app.include_router(coaches_router)
app.include_router(members_router)
app.include_router(memberships_router)
app.include_router(billing_router)
app.include_router(invoice_settings_router)
app.include_router(branding_router)
app.include_router(ocr_router)
app.include_router(dashboard_router)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception: {exc} on path {request.url.path}")
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please check server logs."}
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)

