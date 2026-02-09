"""
BMKG Weather Scraper - Fetch weather data for branch cities.
"""

from __future__ import annotations

import os
import logging
from datetime import datetime, date
from dataclasses import dataclass
from typing import Optional, Dict, List

import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)


@dataclass
class WeatherData:
    """Weather data for a city."""
    branch_id: str
    city: str
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    weather_desc: Optional[str] = None
    wind_speed: Optional[float] = None
    forecast_date: Optional[date] = None
    scraped_at: datetime = None
    
    def __post_init__(self):
        if self.scraped_at is None:
            self.scraped_at = datetime.utcnow()


class BMKGScraper:
    """
    Scrape weather data from BMKG (Badan Meteorologi, Klimatologi, dan Geofisika).
    
    Usage:
        scraper = BMKGScraper()
        weather = await scraper.get_weather("Balikpapan")
        all_weather = await scraper.scrape_all_branches()
    """
    
    # BMKG city codes for each branch
    # These are approximate codes - BMKG uses different identifiers
    CITY_CONFIG = {
        "balikpapan": {
            "branch_id": "balikpapan",
            "city_name": "Balikpapan",
            "bmkg_code": "501496",
            "province": "KalimantanTimur",
        },
        "makassar": {
            "branch_id": "makassar",
            "city_name": "Makassar",
            "bmkg_code": "501266",
            "province": "SulawesiSelatan",
        },
        "medan": {
            "branch_id": "medan",
            "city_name": "Medan",
            "bmkg_code": "501001",
            "province": "SumateraUtara",
        },
    }
    
    # BMKG API endpoints
    BMKG_FORECAST_URL = "https://api.bmkg.go.id/publik/prakiraan-cuaca"
    BMKG_WEB_URL = "https://www.bmkg.go.id/cuaca/prakiraan-cuaca.bmkg"
    
    def __init__(self, timeout: float = 30.0):
        self.client = httpx.AsyncClient(timeout=timeout)
    
    async def close(self):
        """Close the HTTP client."""
        await self.client.aclose()
    
    async def get_weather(self, city: str) -> Optional[WeatherData]:
        """
        Get weather data for a city.
        
        Args:
            city: City name (balikpapan, makassar, medan)
        
        Returns:
            WeatherData or None if failed
        """
        city_lower = city.lower()
        if city_lower not in self.CITY_CONFIG:
            logger.warning(f"Unknown city: {city}")
            return None
        
        config = self.CITY_CONFIG[city_lower]
        
        try:
            # Try BMKG API first
            weather = await self._fetch_from_api(config)
            if weather:
                return weather
            
            # Fallback to web scraping
            weather = await self._scrape_from_web(config)
            return weather
            
        except Exception as e:
            logger.error(f"Error fetching weather for {city}: {e}")
            return None
    
    async def _fetch_from_api(self, config: Dict) -> Optional[WeatherData]:
        """Fetch weather from BMKG API."""
        try:
            # BMKG public API endpoint
            url = f"{self.BMKG_FORECAST_URL}?adm4={config['bmkg_code']}"
            
            response = await self.client.get(url)
            
            if response.status_code != 200:
                logger.debug(f"BMKG API returned {response.status_code}")
                return None
            
            data = response.json()
            
            # Parse API response
            if "data" in data and data["data"]:
                forecast = data["data"][0]
                cuaca = forecast.get("cuaca", [[]])[0]
                
                if cuaca:
                    current = cuaca[0]
                    return WeatherData(
                        branch_id=config["branch_id"],
                        city=config["city_name"],
                        temperature=current.get("t"),
                        humidity=current.get("hu"),
                        weather_desc=current.get("weather_desc"),
                        wind_speed=current.get("ws"),
                        forecast_date=date.today(),
                    )
            
            return None
            
        except Exception as e:
            logger.debug(f"BMKG API error: {e}")
            return None
    
    async def _scrape_from_web(self, config: Dict) -> Optional[WeatherData]:
        """Fallback: scrape weather from BMKG website."""
        try:
            # BMKG prakiraan cuaca page
            url = f"{self.BMKG_WEB_URL}?Provinsi={config['province']}&Kota={config['city_name']}"
            
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            }
            
            response = await self.client.get(url, headers=headers)
            
            if response.status_code != 200:
                return None
            
            soup = BeautifulSoup(response.text, "lxml")
            
            # Try to find weather data in the page
            # This is a fallback and may need adjustment based on actual page structure
            
            # Look for temperature
            temp_elem = soup.find("span", class_="temp") or soup.find("div", class_="suhu")
            temperature = None
            if temp_elem:
                temp_text = temp_elem.get_text(strip=True)
                # Extract number from text like "28°C"
                import re
                temp_match = re.search(r"(\d+)", temp_text)
                if temp_match:
                    temperature = float(temp_match.group(1))
            
            # Look for weather description
            desc_elem = soup.find("span", class_="weather-desc") or soup.find("div", class_="cuaca")
            weather_desc = desc_elem.get_text(strip=True) if desc_elem else None
            
            # Look for humidity
            humidity_elem = soup.find("span", class_="humidity")
            humidity = None
            if humidity_elem:
                hum_text = humidity_elem.get_text(strip=True)
                import re
                hum_match = re.search(r"(\d+)", hum_text)
                if hum_match:
                    humidity = float(hum_match.group(1))
            
            return WeatherData(
                branch_id=config["branch_id"],
                city=config["city_name"],
                temperature=temperature,
                humidity=humidity,
                weather_desc=weather_desc,
                forecast_date=date.today(),
            )
            
        except Exception as e:
            logger.error(f"Web scraping error: {e}")
            return None
    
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
                logger.info(f"Weather fetched for {city}: {weather.temperature}°C")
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
        
        engine = create_engine(db_url)
        Session = sessionmaker(bind=engine)
        session = Session()
        
        saved = 0
        try:
            for weather in weather_data:
                session.execute(
                    text("""
                        INSERT INTO weather_data 
                        (branch_id, temperature, humidity, weather_desc, forecast_date, scraped_at)
                        VALUES (:branch_id, :temp, :humidity, :desc, :forecast_date, :scraped_at)
                    """),
                    {
                        "branch_id": weather.branch_id,
                        "temp": weather.temperature,
                        "humidity": weather.humidity,
                        "desc": weather.weather_desc,
                        "forecast_date": weather.forecast_date,
                        "scraped_at": weather.scraped_at,
                    }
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


# Convenience function
async def fetch_weather(city: str) -> Optional[WeatherData]:
    """Fetch weather for a single city."""
    scraper = BMKGScraper()
    try:
        return await scraper.get_weather(city)
    finally:
        await scraper.close()
