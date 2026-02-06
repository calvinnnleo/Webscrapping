from fastapi import APIRouter, Request, HTTPException, Field
from scraper.config_loader import load_sources_config, ConfigLoadError
from scraper.resolver import ConfigResolver
from pydantic import BaseModel, Optional

router = APIRouter()

class PaginationConfig(BaseModel):
    enabled: bool = False
    next_selector: Optional[str] = None       # CSS selector untuk link "Next"
    page_param: Optional[str] = None          # query param, e.g. "page"
    max_pages: int = Field(default=3, ge=1, le=50)

@router.get("/config")
def show_config(request: Request):
    resolver: ConfigResolver = request.app.state.config_resolver
    return {
        "config_path": request.app.state.config_path,
        "branches": [b.model_dump() for b in resolver.cfg.branches],
        "sources": [s.model_dump() for s in resolver.cfg.sources],
    }

@router.post("/config/reload")
def reload_config(request: Request):
    path = request.app.state.config_path
    try:
        cfg = load_sources_config(path)
    except ConfigLoadError as e:
        raise HTTPException(status_code=400, detail=str(e))

    request.app.state.config_resolver = ConfigResolver(cfg)
    return {"ok": True, "reloaded_from": path, "sources": len(cfg.sources)}
