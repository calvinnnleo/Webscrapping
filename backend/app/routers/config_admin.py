"""
Config admin router.
"""

import sys
from pathlib import Path
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

# Add scraper to path if not already
SCRAPER_PATH = Path(__file__).resolve().parents[3] / "scraper"
if str(SCRAPER_PATH) not in sys.path:
    sys.path.insert(0, str(SCRAPER_PATH))

try:
    from config_loader import load_sources_config, ConfigLoadError
    from resolver import ConfigResolver
    SCRAPER_AVAILABLE = True
except ImportError:
    SCRAPER_AVAILABLE = False

router = APIRouter()


class PaginationConfig(BaseModel):
    enabled: bool = False
    next_selector: Optional[str] = None
    page_param: Optional[str] = None
    max_pages: int = Field(default=3, ge=1, le=50)


@router.get("/config")
def show_config(request: Request):
    """Get current scraper config."""
    if not SCRAPER_AVAILABLE or not hasattr(request.app.state, "config_resolver"):
        return {"error": "Scraper config not available"}
    
    resolver: ConfigResolver = request.app.state.config_resolver
    return {
        "config_path": request.app.state.config_path,
        "branches": [b.model_dump() for b in resolver.cfg.branches],
        "sources": [s.model_dump() for s in resolver.cfg.sources],
    }


@router.post("/config/reload")
def reload_config(request: Request):
    """Reload scraper config from file."""
    if not SCRAPER_AVAILABLE:
        raise HTTPException(status_code=503, detail="Scraper not available")
    
    path = request.app.state.config_path
    try:
        cfg = load_sources_config(path)
    except ConfigLoadError as e:
        raise HTTPException(status_code=400, detail=str(e))

    request.app.state.config_resolver = ConfigResolver(cfg)
    return {"ok": True, "reloaded_from": path, "sources": len(cfg.sources)}

