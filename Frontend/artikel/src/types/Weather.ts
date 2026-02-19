/**
 * Weather — type definitions for weather data structures.
 */

/** Legacy BMKG API response shape (kept for backward compatibility) */
export interface WeatherData {
  lokasi: {
    provinsi: string;
    kota: string;
    kecamatan: string;
    desa: string;
    lat: number;
    lon: number;
  };
  data: Array<{
    cuaca: Array<Array<{ datetime: string; value: number; text: string }>>;
    t: Array<Array<{ datetime: string; value: number; text: string }>>;
    hu: Array<Array<{ datetime: string; value: number; text: string }>>;
  }>;
}

/** New backend (FastAPI) weather response shape */
export interface BranchWeather {
  branch_id: string;
  city: string;
  temperature: number | null;
  humidity: number | null;
  weather_code: number | null;
  weather_desc: string | null;
  wind_speed: number | null;
  wind_direction: string | null;
  forecast_date: string | null;
  scraped_at: string;
}

/** Normalised, UI-ready weather record used by WeatherWidget and WeatherDashboard */
export interface NormalisedWeather {
  weather: string;
  weatherCode: number;
  temperature: number;
  humidity: number;
  datetime: string;
  location: {
    provinsi: string;
    kota: string;
    kecamatan: string;
    desa: string;
    lat: number;
    lon: number;
  };
}

/** Per-city state managed inside WeatherDashboard */
export interface CityWeather {
  city: string;
  weather: string;
  weatherCode: number;
  temperature: number;
  humidity: number;
  location: {
    provinsi: string;
    kota: string;
  };
  loading: boolean;
  error: boolean;
}

/** Legacy alias – kept so existing imports don't break */
export type CityWeatherMapping = Record<string, string>;
