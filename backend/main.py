import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.database import engine, Base, SessionLocal
from app.models import User
from app.routers import (
    auth, dashboard, incidents, routes, vehicles, shipments, alerts,
    assistant, simulator as sim_router, health, citizen_reports as citizen_reports_router,
    weather as weather_router
)
from app.services.simulator import simulator
from scripts.seed_db import seed_database


app = FastAPI(
    title="NEXORA Backend Services",
    description="Spatial Logistics & Route Intelligence Platform for North Eastern India",
    version="1.0.0"
)

from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc: RequestValidationError):
    error_messages = []
    for err in exc.errors():
        msg = err.get("msg", "")
        if msg.startswith("Value error, "):
            msg = msg[len("Value error, "):]
        error_messages.append(msg)
    clean_message = " | ".join(error_messages) if error_messages else "Invalid input data."
    return JSONResponse(
        status_code=400,
        content={"detail": clean_message}
    )

# Register API Routers
app.include_router(health.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(incidents.router, prefix="/api")
app.include_router(routes.router, prefix="/api")
app.include_router(vehicles.router, prefix="/api")
app.include_router(shipments.router, prefix="/api")
app.include_router(alerts.router, prefix="/api")
app.include_router(assistant.router, prefix="/api")
app.include_router(sim_router.router, prefix="/api")
app.include_router(citizen_reports_router.router, prefix="/api")
app.include_router(weather_router.router, prefix="/api")

@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "service": "NEXORA Intelligence API Gateway",
        "region": "North Eastern Region (NER) India",
        "documentation": "/docs"
    }

async def run_telemetry_simulation():
    """Asynchronous background loop moving vehicles step-by-step."""
    print("Telemetry vehicle simulator background task started.")
    while True:
        await asyncio.sleep(10) # Run movement updates every 10 seconds
        db = SessionLocal()
        try:
            simulator.update_positions(db)
        except Exception as e:
            print("Background simulation update failed:", e)
        finally:
            db.close()

@app.on_event("startup")
def startup_event():
    # 1. Initialize DB and run check for seed data
    db = SessionLocal()
    try:
        # Check if tables exist, if not create them
        Base.metadata.create_all(bind=engine)
        
        # Check if users are seeded
        user_count = db.query(User).count()
        if user_count == 0:
            print("Empty database detected. Initiating automated seed...")
            seed_database()
    except Exception as e:
        print("Database startup verification failed:", e)
    finally:
        db.close()

    # 2. Spawn simulation background loop in ASGI container
    asyncio.create_task(run_telemetry_simulation())
