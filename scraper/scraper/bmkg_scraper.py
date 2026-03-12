"""
BMKG Weather Scraper - Fetch weather data from official BMKG API.

BMKG API Documentation:
  Prakiraan Cuaca : https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4={kode_wilayah}
  Peringatan Dini : https://www.bmkg.go.id/alerts/nowcast/id

Kode wilayah mengacu pada Keputusan Menteri Dalam Negeri No. 100.1.1-6117 Tahun 2022.
Batas akses: 60 permintaan per menit per IP.
"""

from __future__ import annotations

import os
import logging
from datetime import datetime, date
from dataclasses import dataclass, field
from typing import Optional, Dict, List, Any

import httpx

logger = logging.getLogger(__name__)


@dataclass
class WeatherData:
    """Weather forecast data for a city."""
    branch_id: str
    city: str
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    weather_code: Optional[int] = None
    weather_desc: Optional[str] = None
    weather_desc_en: Optional[str] = None
    wind_speed: Optional[float] = None
    wind_direction: Optional[str] = None
    cloud_cover: Optional[float] = None
    visibility: Optional[str] = None
    local_datetime: Optional[str] = None
    utc_datetime: Optional[str] = None
    forecast_date: Optional[date] = None
    scraped_at: datetime = field(default_factory=datetime.utcnow)
    is_current_slot: bool = True  # False if this is a future slot used as fallback
 

@dataclass
class WeatherAlert:
    """Weather warning/alert from BMKG Nowcast."""
    event: Optional[str] = None
    headline: Optional[str] = None
    description: Optional[str] = None
    effective: Optional[str] = None
    expires: Optional[str] = None
    sender_name: Optional[str] = None
    web_url: Optional[str] = None


class BMKGScraper:
    """
    Scrape weather data from BMKG official API.

    Official endpoints:
      - Prakiraan cuaca: https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4={kode_wilayah}
      - Peringatan dini: https://www.bmkg.go.id/alerts/nowcast/id

    Usage:
        scraper = BMKGScraper()
        weather = await scraper.get_weather("balikpapan")
        all_weather = await scraper.scrape_all_branches()
        alerts = await scraper.get_weather_alerts()
        await scraper.close()
    """

    # BMKG official API endpoint
    PRAKIRAAN_API = "https://api.bmkg.go.id/publik/prakiraan-cuaca"
    NOWCAST_API = "https://www.bmkg.go.id/alerts/nowcast/id"

    # Kode wilayah administrasi tingkat IV (kelurahan)
    # Format: {provinsi}.{kota/kab}.{kecamatan}.{kelurahan}
    CITY_CONFIG = {
        "balikpapan": {
            "branch_id": "balikpapan",
            "city_name": "Balikpapan",
            "adm4": "64.71.04.1004",       # Kel. Karang Jati, Kec. Balikpapan Tengah
            "province": "Kalimantan Timur",
        },
        "makassar": {
            "branch_id": "makassar",
            "city_name": "Makassar",
            "adm4": "73.71.05.1003",       # Kel. Butung, Kec. Wajo
            "province": "Sulawesi Selatan",
        },
        "medan": {
            "branch_id": "medan",
            "city_name": "Medan",
            "adm4": "12.71.20.1004",       # Kel. Glugur Darat I, Kec. Medan Timur
            "province": "Sumatera Utara",
        },
    }

    def __init__(self, timeout: float = 30.0):
        self.client = httpx.AsyncClient(
            timeout=timeout,
            headers={
                "User-Agent": "SPIL-WebScraper/1.0",
                "Accept": "application/json",
            },
        )

    async def close(self):
        """Close the HTTP client."""
        await self.client.aclose()

    async def get_weather(self, city: str) -> Optional[WeatherData]:
        """
        Get weather forecast for a city from BMKG API.

        Args:
            city: City key (balikpapan, makassar, medan)

        Returns:
            WeatherData with current forecast, or None if failed
        """
        city_lower = city.lower()
        if city_lower not in self.CITY_CONFIG:
            logger.warning(f"Unknown city: {city}. Available: {list(self.CITY_CONFIG.keys())}")
            return None

        config = self.CITY_CONFIG[city_lower]
        adm4_code = config["adm4"]

        try:
            url = f"{self.PRAKIRAAN_API}?adm4={adm4_code}"
            logger.info(f"Fetching weather from BMKG API: {url}")

            response = await self.client.get(url)
            response.raise_for_status()
            data = response.json()

            return self._parse_prakiraan(data, config)

        except httpx.HTTPStatusError as e:
            logger.error(f"BMKG API HTTP error for {city}: {e.response.status_code}")
            return None
        except httpx.TimeoutException:
            logger.error(f"BMKG API timeout for {city}")
            return None
        except Exception as e:
            logger.error(f"Error fetching weather for {city}: {e}")
            return None

    def _parse_prakiraan(self, data: Dict[str, Any], config: Dict) -> Optional[WeatherData]:
        """
        Parse BMKG prakiraan cuaca API response.

        Picks the forecast slot for the **current 3-hour window** — i.e. the most
        recent entry whose utc_datetime is still in the past (or exactly now).
        Using abs() could accidentally pick the *next* upcoming slot, which differs
        from what the BMKG website shows as the current condition.
        API response structure:
        {
            "lokasi": {...},
            "data": [
                {
                    "lokasi": {...},
                    "cuaca": [
                        [   // day 1 — 8 entries per day (per 3 hours)
                            {"utc_datetime": "...", "local_datetime": "...", "t": 28, "hu": 80, "weather_desc": "Berawan", "ws": 5.2, "wd": "N", ...},
                        ],
                        [   // day 2 ...  ]
                    ]
                }
            ]
        }
        """
        try:
            if not data.get("data"):
                logger.warning("BMKG response has no data")
                return None

            first_location = data["data"][0]
            cuaca_days = first_location.get("cuaca", [])

            if not cuaca_days or not cuaca_days[0]:
                logger.warning("No forecast data in BMKG response")
                return None

            now = datetime.utcnow()

            # Strategy: find the LATEST forecast whose utc_datetime <= now
            # This is the 3-hour window we are currently inside.
            best_forecast = None
            best_time = None

            # Also track closest slot overall (for fallback when all are future)
            closest_forecast = None
            closest_diff = None

            for day_forecasts in cuaca_days:
                for fc in day_forecasts:
                    utc_str = fc.get("utc_datetime", "")
                    if not utc_str:
                        continue
                    try:
                        fc_time = datetime.strptime(utc_str, "%Y-%m-%d %H:%M:%S")
                    except (ValueError, TypeError):
                        continue

                    # Track closest slot overall (smallest absolute difference)
                    diff = abs((fc_time - now).total_seconds())
                    if closest_diff is None or diff < closest_diff:
                        closest_diff = diff
                        closest_forecast = fc

                    # Only consider slots that have already started
                    if fc_time <= now:
                        if best_time is None or fc_time > best_time:
                            best_time = fc_time
                            best_forecast = fc

            found_past_slot = best_forecast is not None

            if not best_forecast:
                # BMKG published new data that only contains future slots.
                # This happens when BMKG updates data 2x/day and the current
                # 3-hour window is from the previous publication.
                # Use the closest slot to now (usually the next upcoming one).
                if closest_forecast:
                    best_forecast = closest_forecast
                    gap_min = int(closest_diff / 60) if closest_diff else 0
                    logger.info(
                        f"No past forecast available for {config['city_name']}, "
                        f"using closest slot ({gap_min} min from now)"
                    )
                else:
                    best_forecast = cuaca_days[0][0]
                    logger.warning(f"No valid forecast found for {config['city_name']}, using first entry")

            logger.info(
                f"Selected forecast for {config['city_name']}: "
                f"utc={best_forecast.get('utc_datetime')} | "
                f"local={best_forecast.get('local_datetime')} | "
                f"t={best_forecast.get('t')}°C | "
                f"desc={best_forecast.get('weather_desc')} | "
                f"is_current={found_past_slot}"
            )

            return WeatherData(
                branch_id=config["branch_id"],
                city=config["city_name"],
                temperature=best_forecast.get("t"),
                humidity=best_forecast.get("hu"),
                weather_code=best_forecast.get("weather"),
                weather_desc=best_forecast.get("weather_desc"),
                weather_desc_en=best_forecast.get("weather_desc_en"),
                wind_speed=best_forecast.get("ws"),
                wind_direction=best_forecast.get("wd"),
                cloud_cover=best_forecast.get("tcc"),
                visibility=best_forecast.get("vs_text"),
                local_datetime=best_forecast.get("local_datetime"),
                utc_datetime=best_forecast.get("utc_datetime"),
                forecast_date=date.today(),
                is_current_slot=found_past_slot,
            )

        except (KeyError, IndexError, TypeError) as e:
            logger.error(f"Error parsing BMKG response: {e}")
            return None


    async def get_weather_forecast(self, city: str) -> List[WeatherData]:
        """
        Get 3-day weather forecast for a city from BMKG API without filtering to the current slot.

        Args:
            city: City key (balikpapan, makassar, medan)

        Returns:
            List of WeatherData with all upcoming forecast slots, or empty list if failed
        """
        city_lower = city.lower()
        if city_lower not in self.CITY_CONFIG:
            logger.warning(f"Unknown city: {city}. Available: {list(self.CITY_CONFIG.keys())}")
            return []

        config = self.CITY_CONFIG[city_lower]
        adm4_code = config["adm4"]

        try:
            url = f"{self.PRAKIRAAN_API}?adm4={adm4_code}"
            logger.info(f"Fetching full weather forecast from BMKG API: {url}")

            response = await self.client.get(url)
            response.raise_for_status()
            data = response.json()

            return self._parse_full_forecast(data, config)

        except httpx.HTTPStatusError as e:
            logger.error(f"BMKG API HTTP error for {city}: {e.response.status_code}")
            return []
        except httpx.TimeoutException:
            logger.error(f"BMKG API timeout for {city}")
            return []
        except Exception as e:
            logger.error(f"Error fetching full weather forecast for {city}: {e}")
            return []

    def _parse_full_forecast(self, data: Dict[str, Any], config: Dict) -> List[WeatherData]:
        """
        Parse BMKG prakiraan cuaca API response into a full list of forecasts.
        """
        forecasts = []
        try:
            if not data.get("data"):
                logger.warning("BMKG response has no data")
                return []

            first_location = data["data"][0]
            cuaca_days = first_location.get("cuaca", [])

            if not cuaca_days or not cuaca_days[0]:
                logger.warning("No forecast data in BMKG response")
                return []

            for day_forecasts in cuaca_days:
                for fc in day_forecasts:
                    forecasts.append(
                        WeatherData(
                            branch_id=config["branch_id"],
                            city=config["city_name"],
                            temperature=fc.get("t"),
                            humidity=fc.get("hu"),
                            weather_code=fc.get("weather"),
                            weather_desc=fc.get("weather_desc"),
                            weather_desc_en=fc.get("weather_desc_en"),
                            wind_speed=fc.get("ws"),
                            wind_direction=fc.get("wd"),
                            cloud_cover=fc.get("tcc"),
                            visibility=fc.get("vs_text"),
                            local_datetime=fc.get("local_datetime"),
                            forecast_date=date.today(), # using current date, though ideally we could grab dates from response
                        )
                    )

            logger.info(f"Parsed {len(forecasts)} forecast entries for {config['city_name']}")
            return forecasts

        except (KeyError, IndexError, TypeError) as e:
            logger.error(f"Error parsing full BMKG response: {e}")
            return []


    async def get_weather_alerts(self) -> List[WeatherAlert]:
        """
        Get weather alerts/warnings from BMKG Nowcast API.

        Endpoint: https://www.bmkg.go.id/alerts/nowcast/id
        Returns RSS/XML feed with CAP (Common Alerting Protocol) data.
        """
        try:
            response = await self.client.get(self.NOWCAST_API)
            response.raise_for_status()

            # Parse RSS XML
            from xml.etree import ElementTree as ET
            root = ET.fromstring(response.text)

            alerts = []
            channel = root.find("channel")
            if channel is None:
                return alerts

            for item in channel.findall("item"):
                alert = WeatherAlert(
                    event=item.findtext("title"),
                    headline=item.findtext("title"),
                    description=item.findtext("description"),
                    effective=item.findtext("pubDate"),
                    sender_name=item.findtext("author"),
                    web_url=item.findtext("link"),
                )
                alerts.append(alert)

            logger.info(f"Fetched {len(alerts)} weather alerts from BMKG")
            return alerts

        except Exception as e:
            logger.error(f"Error fetching weather alerts: {e}")
            return []

    async def scrape_all_branches(self) -> List[WeatherData]:
        """
        Scrape weather for all configured branches.

        Returns:
            List of WeatherData for all branches
        """
        results = []

        for city in self.CITY_CONFIG.keys():
            weather = await self.get_weather(city)
            if weather:
                results.append(weather)
                logger.info(
                    f"Weather for {city}: {weather.temperature}°C, "
                    f"{weather.humidity}% humidity, {weather.weather_desc}"
                )
            else:
                logger.warning(f"Failed to fetch weather for {city}")

        return results

    async def save_to_database(
        self,
        weather_data: List[WeatherData],
        database_url: Optional[str] = None,
    ) -> int:
        """
        Save weather data to database.

        Returns:
            Number of records saved
        """
        from sqlalchemy import create_engine, text
        from sqlalchemy.orm import sessionmaker

        db_url = database_url or os.getenv("DATABASE_URL")
        if not db_url:
            logger.error("DATABASE_URL not set, cannot save weather data")
            return 0

        engine = create_engine(db_url)
        Session = sessionmaker(bind=engine)
        session = Session()

        saved = 0
        try:
            for weather in weather_data:
                session.execute(
                    text("""
                        INSERT INTO weather_data
                        (branch_id, temperature, humidity, weather_desc,
                         wind_speed, wind_direction, forecast_date, scraped_at)
                        VALUES (:branch_id, :temp, :humidity, :desc,
                                :wind_speed, :wind_dir, :forecast_date, :scraped_at)
                    """),
                    {
                        "branch_id": weather.branch_id,
                        "temp": weather.temperature,
                        "humidity": weather.humidity,
                        "desc": weather.weather_desc,
                        "wind_speed": weather.wind_speed,
                        "wind_dir": weather.wind_direction,
                        "forecast_date": weather.forecast_date,
                        "scraped_at": weather.scraped_at,
                    },
                )
                saved += 1

            session.commit()
            logger.info(f"Saved {saved} weather records to database")

        except Exception as e:
            logger.error(f"Failed to save weather data: {e}")
            session.rollback()
        finally:
            session.close()

        return saved

    async def get_weather_warning_polygons(self) -> List[Dict[str, Any]]:
        """
        Get active weather warnings mapped with their affected area polygons.
        
        Fetches the RSS feed first to get the active CAP XML links,
        then fetches each CAP XML (with throttling) to extract polygons.
        Returns a list of dictionaries with warning details and polygons.
        """
        import asyncio
        import xmltodict
        
        polygons_list = []
        try:
            # 1. Fetch RSS feed for active alerts
            response = await self.client.get(self.NOWCAST_API + "/rss.xml")
            response.raise_for_status()
            
            from xml.etree import ElementTree as ET
            root = ET.fromstring(response.text)
            
            channel = root.find("channel")
            if channel is None:
                return polygons_list
                
            links = []
            for item in channel.findall("item"):
                link = item.findtext("link")
                if link:
                    links.append(link)
                    
            logger.info(f"Found {len(links)} active weather warnings. Fetching details...")
            
            # 2. Fetch each CAP XML with throttling
            for idx, link in enumerate(links):
                try:
                    cap_response = await self.client.get(link)
                    cap_response.raise_for_status()
                    
                    # Parse XML to dict using xmltodict
                    cap_dict = xmltodict.parse(cap_response.text)
                    
                    # Ensure we have the alert -> info -> area structure
                    alert = cap_dict.get("alert", {})
                    info = alert.get("info", {})
                    
                    # Info can be a list if multiple languages, get first
                    if isinstance(info, list):
                        info = info[0]
                        
                    event = info.get("event", "Peringatan Dini Cuaca")
                    headline = info.get("headline", "Peringatan Dini Cuaca")
                    effective = info.get("effective")
                    expires = info.get("expires")
                    description = info.get("description", "")
                    
                    # Parse areas
                    areas = info.get("area", [])
                    if not isinstance(areas, list):
                        areas = [areas]
                        
                    polygons = []
                    for area in areas:
                        polygon_str = area.get("polygon")
                        if not polygon_str:
                            continue
                            
                        # polygon_str format: "lat,lon lat,lon lat,lon"
                        # Handle multiple polygons defined in one string or list
                        poly_strs = polygon_str if isinstance(polygon_str, list) else [polygon_str]
                        
                        for p_str in poly_strs:
                            coords = []
                            pairs = p_str.split(" ")
                            for pair in pairs:
                                lat_lon = pair.split(",")
                                if len(lat_lon) == 2:
                                    try:
                                        # Leaflet format: [lat, lon]
                                        coords.append([float(lat_lon[0]), float(lat_lon[1])])
                                    except ValueError:
                                        pass
                            
                            if coords:
                                polygons.append(coords)
                    
                    if polygons:
                        polygons_list.append({
                            "event": event,
                            "headline": headline,
                            "effective": effective,
                            "expires": expires,
                            "description": description,
                            "polygons": polygons,
                            "source_link": link
                        })
                    
                except Exception as e:
                    logger.warning(f"Error parsing CAP link {link}: {e}")
                
                # Throttle to respect 60 req/min limit (1 req / 1 sec)
                if idx < len(links) - 1:
                    await asyncio.sleep(1.2)
                    
            logger.info(f"Successfully extracted polygons from {len(polygons_list)} warnings")
            return polygons_list
            
        except Exception as e:
            logger.error(f"Error fetching warning polygons: {e}")
            return polygons_list


# Convenience function
async def fetch_weather(city: str) -> Optional[WeatherData]:
    """Fetch weather for a single city."""
    scraper = BMKGScraper()
    try:
        return await scraper.get_weather(city)
    finally:
        await scraper.close()
