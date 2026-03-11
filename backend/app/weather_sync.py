"""
Background Weather Sync — Pre-fetch BMKG data and store in server memory.

Runs a background asyncio task that:
1. Fetches weather warning polygons from BMKG on startup
2. Re-fetches every 30 minutes automatically
3. Serves cached data instantly to API endpoints (~10ms vs ~25s)

KEY DESIGN: 2-layer cache for weather data
- When BMKG publishes new forecast data, the "current" time slot may disappear
  from the API (BMKG website retains prev publication, API does not)
- We preserve the OLD cached "current weather" until new data has a genuine
  past slot (is_current_slot=True), then we update.
"""

from __future__ import annotations

import asyncio
import logging
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

# Ensure scraper is importable
SCRAPER_PATH = Path(__file__).resolve().parents[2] / "scraper"
if str(SCRAPER_PATH) not in sys.path:
    sys.path.insert(0, str(SCRAPER_PATH))


# ── Sync interval ──
SYNC_INTERVAL_SECONDS = 30 * 60  # 30 minutes


class WeatherCache:
    """
    Singleton-style in-memory cache for BMKG weather data.

    All attributes are class-level so they persist across the app lifetime
    and are accessible from any module via `WeatherCache.weather_data`.
    """

    # ── Current weather cache (per branch) ──
    # Only updated when scraper finds a genuine past slot (is_current_slot=True).
    # This preserves accurate "SAAT INI" data across BMKG publication gaps.
    weather_data: Dict[str, Any] = {}       # branch_id → dict
    weather_updated_at: Optional[datetime] = None

    # ── Warning polygons cache ──
    warnings_data: Optional[List[Dict[str, Any]]] = None
    warnings_updated_at: Optional[datetime] = None
    warnings_sync_error: Optional[str] = None

    # ── Nowcast alerts cache ──
    alerts_data: Optional[List[Dict[str, Any]]] = None
    alerts_updated_at: Optional[datetime] = None

    @classmethod
    def is_warnings_available(cls) -> bool:
        return cls.warnings_data is not None

    @classmethod
    def is_weather_available(cls) -> bool:
        return len(cls.weather_data) > 0

    @classmethod
    def get_status(cls) -> dict:
        """Return a summary of cache status for debugging."""
        branches_info = {}
        for bid, data in cls.weather_data.items():
            branches_info[bid] = {
                "weather_desc": data.get("weather_desc"),
                "temperature": data.get("temperature"),
                "is_current_slot": data.get("is_current_slot"),
                "utc_datetime": data.get("utc_datetime"),
                "local_datetime": data.get("local_datetime"),
            }
        return {
            "weather_cached_branches": branches_info,
            "weather_updated_at": cls.weather_updated_at.isoformat() if cls.weather_updated_at else None,
            "warnings_cached": cls.warnings_data is not None,
            "warnings_count": len(cls.warnings_data) if cls.warnings_data else 0,
            "warnings_updated_at": cls.warnings_updated_at.isoformat() if cls.warnings_updated_at else None,
            "warnings_error": cls.warnings_sync_error,
            "alerts_cached": cls.alerts_data is not None,
            "alerts_count": len(cls.alerts_data) if cls.alerts_data else 0,
            "alerts_updated_at": cls.alerts_updated_at.isoformat() if cls.alerts_updated_at else None,
            "sync_interval_minutes": SYNC_INTERVAL_SECONDS // 60,
        }


def _weather_to_dict(w: Any) -> dict:
    """Convert a WeatherData object to a serializable dict."""
    return {
        "branch_id": w.branch_id,
        "city": w.city,
        "temperature": w.temperature,
        "humidity": w.humidity,
        "weather_code": w.weather_code,
        "weather_desc": w.weather_desc,
        "wind_speed": w.wind_speed,
        "wind_direction": w.wind_direction,
        "forecast_date": str(w.forecast_date) if w.forecast_date else None,
        "visibility": w.visibility,
        "local_datetime": w.local_datetime,
        "utc_datetime": w.utc_datetime,
        "is_current_slot": w.is_current_slot,
        "scraped_at": w.scraped_at.isoformat() if w.scraped_at else datetime.now(timezone.utc).isoformat(),
    }


async def sync_weather_data() -> None:
    """
    Fetch weather data for all branches with 2-layer preservation.

    KEY LOGIC:
    - If scraper returns is_current_slot=True → update cache (genuine current data)
    - If scraper returns is_current_slot=False → KEEP old cached data
      (old data is from previous BMKG publication and is more accurate for "now")
    - If no old data exists yet → use whatever we got (first startup)
    """
    try:
        from scraper.bmkg_scraper import BMKGScraper

        logger.info("⏳ Syncing weather data for all branches from BMKG...")
        scraper = BMKGScraper()
        try:
            weather_list = await scraper.scrape_all_branches()
        finally:
            await scraper.close()

        updated_count = 0
        preserved_count = 0

        for w in weather_list:
            new_data = _weather_to_dict(w)
            old_data = WeatherCache.weather_data.get(w.branch_id)

            if w.is_current_slot:
                # Genuine past slot found → update cache
                WeatherCache.weather_data[w.branch_id] = new_data
                updated_count += 1
                logger.info(
                    f"  ✅ {w.city}: updated → {w.weather_desc} {w.temperature}°C "
                    f"(slot {w.local_datetime})"
                )
            elif old_data is not None:
                # Future slot only, but we have older accurate data → preserve it
                preserved_count += 1
                logger.info(
                    f"  🔒 {w.city}: preserved old data → "
                    f"{old_data.get('weather_desc')} {old_data.get('temperature')}°C "
                    f"(new slot {w.local_datetime} is future, keeping old)"
                )
            else:
                # No old data + future slot = first startup, use what we have
                WeatherCache.weather_data[w.branch_id] = new_data
                updated_count += 1
                logger.info(
                    f"  ⚠️ {w.city}: first sync, using future slot → "
                    f"{w.weather_desc} {w.temperature}°C (slot {w.local_datetime})"
                )

        WeatherCache.weather_updated_at = datetime.now(timezone.utc)
        logger.info(
            f"✅ Weather sync done: {updated_count} updated, "
            f"{preserved_count} preserved from previous sync"
        )

    except Exception as e:
        logger.error(f"❌ Failed to sync weather data: {e}")


async def sync_weather_warnings() -> None:
    """Fetch BMKG warning polygons and store in cache."""
    try:
        from scraper.bmkg_scraper import BMKGScraper

        logger.info("⏳ Syncing weather warning polygons from BMKG...")
        scraper = BMKGScraper()
        try:
            data = await scraper.get_weather_warning_polygons()
        finally:
            await scraper.close()

        WeatherCache.warnings_data = data
        WeatherCache.warnings_updated_at = datetime.now(timezone.utc)
        WeatherCache.warnings_sync_error = None
        logger.info(
            f"✅ Weather warnings synced: {len(data)} warnings cached "
            f"at {WeatherCache.warnings_updated_at.isoformat()}"
        )

    except Exception as e:
        WeatherCache.warnings_sync_error = str(e)
        logger.error(f"❌ Failed to sync weather warnings: {e}")


async def sync_weather_alerts() -> None:
    """Fetch BMKG nowcast alerts and store in cache."""
    try:
        from scraper.bmkg_scraper import BMKGScraper

        logger.info("⏳ Syncing weather alerts from BMKG...")
        scraper = BMKGScraper()
        try:
            alerts = await scraper.get_weather_alerts()
        finally:
            await scraper.close()

        WeatherCache.alerts_data = [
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
        ]
        WeatherCache.alerts_updated_at = datetime.now(timezone.utc)
        logger.info(
            f"✅ Weather alerts synced: {len(alerts)} alerts cached "
            f"at {WeatherCache.alerts_updated_at.isoformat()}"
        )

    except Exception as e:
        logger.error(f"❌ Failed to sync weather alerts: {e}")


async def _sync_all() -> None:
    """Run all sync tasks. Weather data first (fast), then warnings (slow)."""
    await sync_weather_data()
    await sync_weather_alerts()
    await sync_weather_warnings()


async def start_weather_sync() -> None:
    """
    Background loop — runs immediately on startup, then every 30 minutes.

    This function is designed to be called via asyncio.create_task() from
    the FastAPI lifespan handler. It runs forever until cancelled.
    """
    logger.info(
        f"🚀 Background weather sync started "
        f"(interval: {SYNC_INTERVAL_SECONDS // 60} minutes)"
    )

    # Initial sync on startup
    await _sync_all()

    # Periodic re-sync
    while True:
        await asyncio.sleep(SYNC_INTERVAL_SECONDS)
        logger.info("🔄 Periodic weather sync triggered...")
        await _sync_all()
