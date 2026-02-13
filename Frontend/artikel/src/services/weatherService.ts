import type { WeatherData } from "@/types/Weather";

// Mapping nama cabang ke kode wilayah BMKG
export const CITY_CODES: { [key: string]: string } = {
  "Balikpapan": "6472010009", // Kode Balikpapan Tengah
  "Makassar": "7371010001", // Kode Makassar
  "Medan": "1275011001", // Kode Medan Kota
};

// Mock data untuk fallback ketika API tidak tersedia
const MOCK_WEATHER: { [key: string]: WeatherData } = {
  "Balikpapan": {
    lokasi: {
      provinsi: "Kalimantan Timur",
      kota: "Balikpapan",
      kecamatan: "Balikpapan Tengah",
      desa: "-",
      lat: -1.2704,
      lon: 116.8333,
    },
    data: [
      {
        cuaca: [[
          { datetime: new Date().toISOString(), value: 1, text: "Cerah Berawan" },
        ]],
        t: [[
          { datetime: new Date().toISOString(), value: 31, text: "31" },
        ]],
        hu: [[
          { datetime: new Date().toISOString(), value: 75, text: "75" },
        ]],
      },
    ],
  },
  "Makassar": {
    lokasi: {
      provinsi: "Sulawesi Selatan",
      kota: "Makassar",
      kecamatan: "Makassar",
      desa: "-",
      lat: -8.6705,
      lon: 115.2126,
    },
    data: [
      {
        cuaca: [[
          { datetime: new Date().toISOString(), value: 61, text: "Hujan Sedang" },
        ]],
        t: [[
          { datetime: new Date().toISOString(), value: 28, text: "28" },
        ]],
        hu: [[
          { datetime: new Date().toISOString(), value: 85, text: "85" },
        ]],
      },
    ],
  },
  "Medan": {
    lokasi: {
      provinsi: "Sumatera Utara",
      kota: "Medan",
      kecamatan: "Medan Kota",
      desa: "-",
      lat: 3.1412,
      lon: 98.6722,
    },
    data: [
      {
        cuaca: [[
          { datetime: new Date().toISOString(), value: 60, text: "Hujan Ringan" },
        ]],
        t: [[
          { datetime: new Date().toISOString(), value: 26, text: "26" },
        ]],
        hu: [[
          { datetime: new Date().toISOString(), value: 80, text: "80" },
        ]],
      },
    ],
  },
};

export async function getWeatherByCity(cityName: string): Promise<WeatherData | null> {
  try {
    const kodeWilayah = CITY_CODES[cityName];
    
    if (!kodeWilayah) {
      console.error(`Kode wilayah tidak ditemukan untuk: ${cityName}`);
      return MOCK_WEATHER[cityName] || null;
    }

    try {
      // Coba fetch dari API melalui proxy dengan timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      const response = await fetch(
        `/api/bmkg/prakiraan-cuaca?adm4=${kodeWilayah}`,
        { 
          method: 'GET',
          headers: {
            'Accept': 'application/json'
          },
          signal: controller.signal
        }
      );
      
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        
        // Validasi struktur data
        if (data && data.data && Array.isArray(data.data) && data.data.length > 0) {
          console.log("Weather data fetched successfully for:", cityName);
          return data;
        }
      }
    } catch (fetchError) {
      console.warn(`Failed to fetch from API for ${cityName}, using mock data:`, fetchError);
    }

    // Fallback ke mock data
    console.log(`Using mock data for: ${cityName}`);
    return MOCK_WEATHER[cityName] || null;
  } catch (error) {
    console.error("Error fetching weather data:", error);
    return MOCK_WEATHER[cityName] || null;
  }
}

// Helper function untuk mendapatkan cuaca terkini (jam sekarang)
export function getCurrentWeather(weatherData: WeatherData) {
  if (!weatherData || !weatherData.data || weatherData.data.length === 0) {
    console.warn("No weather data available");
    return null;
  }

  try {
    const currentData = weatherData.data[0];

    // Ambil data cuaca hari ini (indeks pertama)
    const todayWeather = currentData?.cuaca?.[0]?.[0];
    const todayTemp = currentData?.t?.[0]?.[0];
    const todayHumidity = currentData?.hu?.[0]?.[0];

    if (!todayWeather || !todayTemp) {
      console.warn("Weather or temperature data not found", {
        weather: todayWeather,
        temp: todayTemp,
        humidity: todayHumidity
      });
      return null;
    }

    return {
      weather: todayWeather?.text || "Tidak tersedia",
      weatherCode: todayWeather?.value || 0,
      temperature: todayTemp?.value || 0,
      humidity: todayHumidity?.value || 0,
      datetime: todayWeather?.datetime || new Date().toISOString(),
      location: {
        provinsi: weatherData.lokasi?.provinsi || "",
        kota: weatherData.lokasi?.kota || "",
        kecamatan: weatherData.lokasi?.kecamatan || "",
        desa: weatherData.lokasi?.desa || "",
        lat: weatherData.lokasi?.lat || 0,
        lon: weatherData.lokasi?.lon || 0,
      },
    };
  } catch (error) {
    console.error("Error parsing weather data:", error);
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
