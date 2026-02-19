/**
 * weatherService.ts — Fetch weather data from the backend API.
 * Branch/city mappings are sourced from @/constants/branches.
 */

import type { BranchWeather, WeatherData, NormalisedWeather } from "@/types/Weather";
import { CITY_TO_BRANCH_ID } from "@/constants/branches";

const BASE_API = "/api/weather";

/** Fetch current weather for a display city name (e.g. "Balikpapan"). */
export async function getWeatherByCity(
  cityName: string
): Promise<BranchWeather | null> {
  const branchId = CITY_TO_BRANCH_ID[cityName];
  if (!branchId) {
    console.error(`Unknown city for backend mapping: ${cityName}`);
    return null;
  }

  try {
    const resp = await fetch(`${BASE_API}/${branchId}`);
    if (!resp.ok) {
      console.warn(`Weather fetch failed for ${branchId}: ${resp.status}`);
      return null;
    }
    const data: BranchWeather = await resp.json();
    // Ensure consistent casing for UI
    return { ...data, city: cityName };
  } catch (error) {
    console.error("Error fetching weather data:", error);
    return null;
  }
}

/**
 * Normalise a backend BranchWeather (or legacy WeatherData) into a
 * consistent NormalisedWeather shape for UI components.
 */
export function getCurrentWeather(
  data: BranchWeather | WeatherData | null
): NormalisedWeather | null {
  if (!data) return null;

  // New backend response
  if ("weather_desc" in data) {
    const bw = data as BranchWeather;
    return {
      weather: bw.weather_desc ?? "Tidak tersedia",
      weatherCode: bw.weather_code ?? 0,
      temperature: bw.temperature ?? 0,
      humidity: bw.humidity ?? 0,
      datetime: bw.scraped_at ?? new Date().toISOString(),
      location: {
        provinsi: "",
        kota: bw.city,
        kecamatan: "",
        desa: "",
        lat: 0,
        lon: 0,
      },
    };
  }

  // Legacy BMKG structure
  const legacy = data as WeatherData;
  if (!legacy.data || legacy.data.length === 0) return null;

  try {
    const currentData = legacy.data[0];
    const todayWeather = currentData?.cuaca?.[0]?.[0];
    const todayTemp = currentData?.t?.[0]?.[0];
    const todayHumidity = currentData?.hu?.[0]?.[0];

    if (!todayWeather || !todayTemp) return null;

    return {
      weather: todayWeather.text ?? "Tidak tersedia",
      weatherCode: todayWeather.value ?? 0,
      temperature: todayTemp.value ?? 0,
      humidity: todayHumidity?.value ?? 0,
      datetime: todayWeather.datetime ?? new Date().toISOString(),
      location: {
        provinsi: legacy.lokasi?.provinsi ?? "",
        kota: legacy.lokasi?.kota ?? "",
        kecamatan: legacy.lokasi?.kecamatan ?? "",
        desa: legacy.lokasi?.desa ?? "",
        lat: legacy.lokasi?.lat ?? 0,
        lon: legacy.lokasi?.lon ?? 0,
      },
    };
  } catch (error) {
    console.error("Error parsing legacy weather data:", error);
    return null;
  }
}

/** Map a BMKG weather code to an emoji icon. */
export function getWeatherIcon(weatherCode: number): string {
  const icons: Record<number, string> = {
    0: "☀️",
    1: "⛅",
    2: "⛅",
    3: "☁️",
    4: "🌫️",
    5: "🌫️",
    10: "🌫️",
    45: "🌫️",
    60: "🌧️",
    61: "🌧️",
    63: "🌧️",
    80: "🌦️",
    95: "⛈️",
    97: "⛈️",
  };
  return icons[weatherCode] ?? "🌤️";
}
