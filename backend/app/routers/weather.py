"""
Weather router - BMKG weather data per branch.

Uses official BMKG API:
  - Prakiraan cuaca: https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4={kode}
  - Peringatan dini: https://www.bmkg.go.id/alerts/nowcast/id
"""

from __future__ import annotations

import sys
import importlib.util
from pathlib import Path
from typing import Optional, List

from fastapi import APIRouter, HTTPException

from ..schemas import WeatherResponse

# Directly load bmkg_scraper.py by file path to avoid broken relative imports
# in scraper/__init__.py
_BMKG_PATH = Path(__file__).resolve().parents[3] / "scraper" / "scraper" / "bmkg_scraper.py"

def _load_bmkg_scraper():
    """Load BMKGScraper directly from file, bypassing package __init__.py."""
    if "bmkg_scraper" in sys.modules:
        return sys.modules["bmkg_scraper"].BMKGScraper
        
    if not _BMKG_PATH.exists():
        raise ImportError(f"bmkg_scraper.py not found at {_BMKG_PATH}")
    spec = importlib.util.spec_from_file_location("bmkg_scraper", str(_BMKG_PATH))
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not create module spec for {_BMKG_PATH}")
    mod = importlib.util.module_from_spec(spec)
    
    # Must add to sys.modules BEFORE exec_module so dataclasses can resolve type hints!
    sys.modules["bmkg_scraper"] = mod
    
    spec.loader.exec_module(mod)
    return mod.BMKGScraper

router = APIRouter(prefix="/weather", tags=["weather"])


# City mapping for branches
BRANCH_CITY_MAP = {
    "balikpapan": "balikpapan",
    "makassar": "makassar",
    "medan": "medan",
}



@router.get("/{branch_id}", response_model=WeatherResponse)
async def get_weather_for_branch(branch_id: str):
    """
    Get current weather forecast for a specific branch location.

    Uses BMKG official API (prakiraan cuaca).
    Currently supports: balikpapan, makassar, medan
    """
    branch_lower = branch_id.lower()

    if branch_lower not in BRANCH_CITY_MAP:
        raise HTTPException(
            status_code=400,
            detail=f"Weather not available for branch: {branch_id}. "
                   f"Available: {list(BRANCH_CITY_MAP.keys())}",
        )

    city = BRANCH_CITY_MAP[branch_lower]

    try:
        BMKGScraper = _load_bmkg_scraper()

        scraper = BMKGScraper()
        try:
            weather = await scraper.get_weather(city)
        finally:
            await scraper.close()

        if not weather:
            raise HTTPException(
                status_code=503,
                detail=f"Could not fetch weather for {city} from BMKG",
            )

        return WeatherResponse(
            branch_id=weather.branch_id,
            city=weather.city,
            temperature=weather.temperature,
            humidity=weather.humidity,
            weather_code=weather.weather_code,
            weather_desc=weather.weather_desc,
            wind_speed=weather.wind_speed,
            wind_direction=weather.wind_direction,
            forecast_date=weather.forecast_date,
            scraped_at=weather.scraped_at,
        )

    except ImportError:
        import traceback
        raise HTTPException(
            status_code=500,
            detail=f"BMKG scraper import error: {traceback.format_exc()}",
        )
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching weather: {traceback.format_exc()}",
        )


@router.get("", response_model=List[WeatherResponse])
async def get_all_weather():
    """
    Get weather forecast for all branches.

    Uses BMKG official API for each branch location.
    """
    try:
        BMKGScraper = _load_bmkg_scraper()

        scraper = BMKGScraper()
        try:
            weather_list = await scraper.scrape_all_branches()
        finally:
            await scraper.close()

        return [
            WeatherResponse(
                branch_id=w.branch_id,
                city=w.city,
                temperature=w.temperature,
                humidity=w.humidity,
                weather_code=w.weather_code,
                weather_desc=w.weather_desc,
                wind_speed=w.wind_speed,
                wind_direction=w.wind_direction,
                forecast_date=w.forecast_date,
                scraped_at=w.scraped_at,
            )
            for w in weather_list
        ]

    except ImportError:
        import traceback
        raise HTTPException(
            status_code=500,
            detail=f"BMKG scraper import error: {traceback.format_exc()}",
        )
    except Exception as e:
        import traceback
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching weather: {traceback.format_exc()}",
        )


@router.get("/alerts/nowcast")
async def get_weather_alerts():
    """
    Get active weather alerts from BMKG Nowcast.

    Endpoint: https://www.bmkg.go.id/alerts/nowcast/id
    Returns current weather warnings across Indonesia.
    """
    try:
        BMKGScraper = _load_bmkg_scraper()

        scraper = BMKGScraper()
        try:
            alerts = await scraper.get_weather_alerts()
        finally:
            await scraper.close()

        return {
            "total": len(alerts),
            "alerts": [
                {
                    "event": a.event,
                    "headline": a.headline,
                    "description": a.description,
                    "effective": a.effective,
                    "expires": a.expires,
                    "sender_name": a.sender_name,
                    "web_url": a.web_url,
                }
                for a in alerts
            ],
        }

    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="BMKG scraper module not available",
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching alerts: {str(e)}",
        )
