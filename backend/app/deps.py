"""
Dependencies for FastAPI.
"""

import os
import sys
from typing import Generator, Any
from pathlib import Path
from dotenv import load_dotenv
from fastapi import Request
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

# Add scraper to path
SCRAPER_PATH = Path(__file__).resolve().parents[2] / "scraper"
if str(SCRAPER_PATH) not in sys.path:
    sys.path.insert(0, str(SCRAPER_PATH))

# Load .env file automatically (check backend/.env first, then project root)
_backend_dir = Path(__file__).resolve().parents[1]
_project_root = Path(__file__).resolve().parents[2]

load_dotenv(_backend_dir / ".env")       # backend/.env
load_dotenv(_project_root / ".env")      # project root .env (fallback)

# Database URL from environment
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError(
        "DATABASE_URL environment variable is required.\n"
        "Fix: copy backend/.env.example → backend/.env and fill in your values.\n"
        "Example: DATABASE_URL=postgresql://postgres:12345@localhost:5432/webscrap"
    )

# Create engine and session factory
_engine = create_engine(DATABASE_URL, pool_pre_ping=True)
_SessionFactory = sessionmaker(bind=_engine, autocommit=False, autoflush=False)


def get_db() -> Generator[Session, None, None]:
    """Database session dependency."""
    db = _SessionFactory()
    try:
        yield db
    finally:
        db.close()


def get_config_resolver(request: Request) -> Any:
    """Config resolver dependency."""
    if hasattr(request.app.state, "config_resolver"):
        return request.app.state.config_resolver
    return None