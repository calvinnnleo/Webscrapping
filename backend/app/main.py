"""
FastAPI main application.
"""

from __future__ import annotations

import os
import sys
import asyncio
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

# Add scraper to path
SCRAPER_PATH = Path(__file__).resolve().parents[2] / "scraper"
if str(SCRAPER_PATH) not in sys.path:
    sys.path.insert(0, str(SCRAPER_PATH))

# Try to import scraper modules (may not be available in all environments)
try:
    from config_loader import load_sources_config
    from resolver import ConfigResolver
    SCRAPER_AVAILABLE = True
except ImportError:
    SCRAPER_AVAILABLE = False

from .routers.config_admin import router as config_admin_router
from .routers.articles import router as articles_router
from .routers.branches import router as branches_router
from .routers.logs import router as logs_router
from .routers.weather import router as weather_router
from .routers.summary import router as summary_router
from .routers.token_usage import router as token_usage_router
from .websocket.token_stream import get_token_stream_manager

DEFAULT_CONFIG_PATH = SCRAPER_PATH / "scraper" / "config" / "sources.yaml"

# Check if scheduler should be enabled
ENABLE_SCHEDULER = os.getenv("ENABLE_SCHEDULER", "false").lower() == "true"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    # Load config if scraper is available
    if SCRAPER_AVAILABLE and DEFAULT_CONFIG_PATH.exists():
        try:
            cfg = load_sources_config(DEFAULT_CONFIG_PATH)
            app.state.config_path = str(DEFAULT_CONFIG_PATH)
            app.state.config_resolver = ConfigResolver(cfg)
        except Exception as e:
            print(f"Warning: Could not load config: {e}")
    
    # Start scheduler if enabled
    if ENABLE_SCHEDULER:
        try:
            from scheduler.cron_jobs import get_scheduler
            scheduler = get_scheduler()
            scheduler.start()
            app.state.scheduler = scheduler
        except Exception as e:
            print(f"Warning: Could not start scheduler: {e}")

    # Automatic Cleanup: Reset 'processing' articles to 'pending'
    try:
        from sqlalchemy import create_engine, text
        db_url = os.getenv("DATABASE_URL", "postgresql://postgres:12345@localhost:5432/webscrap")
        engine = create_engine(db_url)
        with engine.connect() as conn:
            res = conn.execute(text("UPDATE articles SET summary_status = 'pending' WHERE summary_status = 'processing'"))
            conn.commit()
            if res.rowcount > 0:
                print(f"Startup: Reset {res.rowcount} stuck articles from 'processing' to 'pending'.")
        engine.dispose()
    except Exception as e:
        print(f"Warning: Could not perform startup cleanup: {e}")

    # Start background weather sync (pre-fetches BMKG data every 30 min)
    sync_task = None
    try:
        from .weather_sync import start_weather_sync
        sync_task = asyncio.create_task(start_weather_sync())
        print("✅ Background weather sync task started (interval: 30 min)")
    except Exception as e:
        print(f"Warning: Could not start weather sync: {e}")

    yield
    
    # Shutdown background weather sync
    if sync_task is not None:
        sync_task.cancel()
        try:
            await sync_task
        except asyncio.CancelledError:
            pass

    # Shutdown scheduler
    if ENABLE_SCHEDULER and hasattr(app.state, "scheduler"):
        app.state.scheduler.shutdown()


app = FastAPI(
    title="Web Scraping Dashboard API",
    description="Backend API for news scraping and aggregation",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(articles_router)
app.include_router(branches_router)
app.include_router(logs_router)
app.include_router(weather_router)
app.include_router(config_admin_router, prefix="/admin", tags=["admin"])
app.include_router(summary_router, tags=["summaries"])
app.include_router(token_usage_router)


@app.get("/", tags=["health"])
async def root():
    """Root endpoint."""
    return {"message": "Web Scraping Dashboard API", "status": "running"}


@app.get("/health", tags=["health"])
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# ==================== WebSocket Endpoints ====================

token_stream_manager = get_token_stream_manager()


@app.websocket("/ws/tokens")
async def websocket_tokens(websocket: WebSocket):
    """
    WebSocket endpoint for real-time token usage streaming.
    
    Connect to receive:
    - Token usage updates when LLM is called
    - Scraping progress updates
    - Summarization progress updates
    """
    await token_stream_manager.connect(websocket)
    try:
        # Send welcome message
        await token_stream_manager.send_personal(websocket, {
            "type": "connected",
            "message": "Connected to token stream",
            "connections": token_stream_manager.get_connection_count(),
        })
        
        # Keep connection alive
        while True:
            data = await websocket.receive_text()
            # Handle incoming messages (ping/pong, etc.)
            if data == "ping":
                await token_stream_manager.send_personal(websocket, {"type": "pong"})
    except WebSocketDisconnect:
        token_stream_manager.disconnect(websocket)


@app.get("/ws/stats", tags=["websocket"])
async def websocket_stats():
    """Get WebSocket connection statistics."""
    return {
        "active_connections": token_stream_manager.get_connection_count(),
    }

