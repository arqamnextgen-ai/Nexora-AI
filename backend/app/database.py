import os
import sys
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from config import settings

Base = declarative_base()

# Attempt connection to PostgreSQL. If unavailable, seamlessly use local SQLite DB.
DATABASE_URL = settings.RESOLVED_DATABASE_URL
IS_SQLITE = False

try:
    # Quick probe to test if PostgreSQL port is active
    test_engine = create_engine(DATABASE_URL, connect_args={"connect_timeout": 2})
    with test_engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    engine = create_engine(DATABASE_URL, pool_pre_ping=True)
    print("[OK] Successfully connected to PostgreSQL (PostGIS) database.")
except Exception as e:
    # PostgreSQL is offline, fallback gracefully to SQLite
    IS_SQLITE = True
    sqlite_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "nexora.db"))
    DATABASE_URL = f"sqlite:///{sqlite_path}"
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True
    )
    print(f"[INFO] PostgreSQL not reachable. Using local SQLite database at: {sqlite_path}")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    """FastAPI database session dependency."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
