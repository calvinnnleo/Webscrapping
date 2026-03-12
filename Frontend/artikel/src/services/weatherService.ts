import type { BranchWeather, WeatherData } from "@/types/Weather";

// Balikpapan (Klandasan Ilir, Kecamatan Balikpapan Kota): 64.71.06.1004
// Makassar (Bontomarannu Kec. Mariso ): 73.71.01.1001
// Medan (Medan Tenggara, Kecamatan Medan Denai): 12.71.04.1006
// Mapping nama cabang ke kode wilayah BMKG (kept for reference, but not used for fetching anymore)
export const CITY_CODES: { [key: string]: string } = {
  "Balikpapan": "64.71.04.1004",
  "Makassar": "73.71.05.1003",
  "Medan": "12.71.20.1004",
};

// Start using Backend API
const BASE_API = "/api/weather";

export async function getWeatherByCity(cityName: string): Promise<BranchWeather | null> {
  try {
    // City name mapping to branch_id
    const branchMap: Record<string, string> = {
      "Balikpapan": "balikpapan",
      "Makassar": "makassar",
      "Medan": "medan"
    };

    const branchId = branchMap[cityName];
    if (!branchId) {
      console.error(`Unknown city for backend: ${cityName}`);
      return null;
    }

    const resp = await fetch(`${BASE_API}/${branchId}`);
    if (!resp.ok) {
      console.warn(`Backend weather fetch failed for ${branchId}: ${resp.status}`);
      return null;
    }

    const data: BranchWeather = await resp.json();

    // Enrich with city name if missing or normalize
    return {
      ...data,
      city: cityName // Ensure consistent casing for UI
    };
  } catch (error) {
    console.error("Error fetching weather data:", error);
    return null;
  }
}

// Helper function to adapt Backend response to UI format
// Now accepts BranchWeather (from backend) OR WeatherData (legacy structure, though we try to avoid it)
export function getCurrentWeather(data: BranchWeather | WeatherData | null) {
  if (!data) return null;

  // Check if it's the new Backend response
  if ('weather_desc' in data) {
    const bw = data as BranchWeather;
    return {
      weather: bw.weather_desc || "Tidak tersedia",
      weatherCode: bw.weather_code || 0,
      temperature: bw.temperature || 0,
      humidity: bw.humidity || 0,
      datetime: bw.scraped_at || new Date().toISOString(),
      location: {
        provinsi: "", // Backend might not send this, generic placement
        kota: bw.city,
        kecamatan: "",
        desa: "",
        lat: 0,
        lon: 0,
      },
    };
  }

  // Legacy path (if data comes from BMKG structure directly)
  const legacy = data as WeatherData;
  if (!legacy.data || legacy.data.length === 0) return null;

  try {
    const currentData = legacy.data[0];
    const todayWeather = currentData?.cuaca?.[0]?.[0];
    const todayTemp = currentData?.t?.[0]?.[0];
    const todayHumidity = currentData?.hu?.[0]?.[0];

    if (!todayWeather || !todayTemp) return null;

    return {
      weather: todayWeather?.text || "Tidak tersedia",
      weatherCode: todayWeather?.value || 0,
      temperature: todayTemp?.value || 0,
      humidity: todayHumidity?.value || 0,
      datetime: todayWeather?.datetime || new Date().toISOString(),
      location: {
        provinsi: legacy.lokasi?.provinsi || "",
        kota: legacy.lokasi?.kota || "",
        kecamatan: legacy.lokasi?.kecamatan || "",
        desa: legacy.lokasi?.desa || "",
        lat: legacy.lokasi?.lat || 0,
        lon: legacy.lokasi?.lon || 0,
      },
    };
  } catch (error) {
    console.error("Error parsing legacy weather data:", error);
    return null;
  }
}

// Mapping kode cuaca BMKG ke emoji/icon
export function getWeatherIcon(weatherCode: number): string {
  const weatherIcons: { [key: number]: string } = {
    0: "☀️", // Cerah
    1: "⛅", // Cerah Berawan
    2: "⛅", // Cerah Berawan
    3: "☁️", // Berawan
    4: "🌫️", // Berawan Tebal
    5: "🌫️", // Udara Kabur
    10: "🌫️", // Asap
    45: "🌫️", // Kabut
    60: "🌧️", // Hujan Ringan
    61: "🌧️", // Hujan Sedang
    63: "🌧️", // Hujan Lebat
    80: "🌦️", // Hujan Lokal
    95: "⛈️", // Hujan Petir
    97: "⛈️", // Hujan Petir
  };

  return weatherIcons[weatherCode] || "🌤️";
}
