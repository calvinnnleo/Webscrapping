from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI

from scraper.config_loader import load_sources_config
from scraper.resolver import ConfigResolver

from .routers.config_admin import router as config_admin_router
from .routers.summary import router as summary_router

DEFAULT_CONFIG_PATH = Path(__file__).resolve().parents[2] / "scraper" / "scraper" / "config" / "sources.yaml"

@asynccontextmanager
async def lifespan(app: FastAPI):
    cfg = load_sources_config(DEFAULT_CONFIG_PATH)
    app.state.config_path = str(DEFAULT_CONFIG_PATH)
    app.state.config_resolver = ConfigResolver(cfg)
    yield

app = FastAPI(lifespan=lifespan)

app.include_router(config_admin_router, prefix="/admin", tags=["admin"])
app.include_router(summary_router, prefix="/api", tags=["summaries"])
