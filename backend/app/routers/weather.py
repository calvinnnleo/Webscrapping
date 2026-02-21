"""
Weather router - BMKG weather data per branch.

Uses official BMKG API:
  - Prakiraan cuaca: https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4={kode}
  - Peringatan dini: https://www.bmkg.go.id/alerts/nowcast/id
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Optional, List

from fastapi import APIRouter, HTTPException

# Add scraper to path for BMKG scraper
SCRAPER_PATH = Path(__file__).resolve().parents[3] / "scraper"
if str(SCRAPER_PATH) not in sys.path:
    sys.path.insert(0, str(SCRAPER_PATH))

from ..schemas import WeatherResponse

router = APIRouter(prefix="/weather", tags=["weather"])


# City mapping for branches
BRANCH_CITY_MAP = {
    "balikpapan": "balikpapan",
    "makassar": "makassar",
    "medan": "medan",
}


<<<<<<< HEAD
@router.get("/alerts/nowcast")
async def get_weather_alerts():
    """
    Get active weather alerts from BMKG Nowcast.

    Endpoint: https://www.bmkg.go.id/alerts/nowcast/id
    Returns current weather warnings across Indonesia.
    """
    try:
        from scraper.bmkg_scraper import BMKGScraper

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


=======
>>>>>>> origin/calvin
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
        from scraper.bmkg_scraper import BMKGScraper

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
        raise HTTPException(
            status_code=500,
            detail="BMKG scraper module not available",
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching weather: {str(e)}",
        )


@router.get("", response_model=List[WeatherResponse])
async def get_all_weather():
    """
    Get weather forecast for all branches.

    Uses BMKG official API for each branch location.
    """
    try:
        from scraper.bmkg_scraper import BMKGScraper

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
        raise HTTPException(
            status_code=500,
            detail="BMKG scraper module not available",
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching weather: {str(e)}",
        )


@router.get("/alerts/nowcast")
async def get_weather_alerts():
    """
    Get active weather alerts from BMKG Nowcast.

    Endpoint: https://www.bmkg.go.id/alerts/nowcast/id
    Returns current weather warnings across Indonesia.
    """
    try:
        from scraper.bmkg_scraper import BMKGScraper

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
