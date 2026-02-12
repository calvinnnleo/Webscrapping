import { useState, useEffect } from "react";
import { cabangList } from "@/constants/cabang";
import { getWeatherByCity, getCurrentWeather, getWeatherIcon } from "@/services/weatherService";

interface CityWeather {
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

export function WeatherDashboard() {
  const [weatherData, setWeatherData] = useState<CityWeather[]>([]);

  useEffect(() => {
    async function fetchAllWeather() {
      const initialData: CityWeather[] = cabangList.map((city) => ({
        city,
        weather: "",
        weatherCode: 0,
        temperature: 0,
        humidity: 0,
        location: { provinsi: "", kota: "" },
        loading: true,
        error: false,
      }));

      setWeatherData(initialData);

      const promises = cabangList.map(async (city, index) => {
        try {
          const data = await getWeatherByCity(city);
          
          if (!data) {
            return {
              ...initialData[index],
              loading: false,
              error: true,
            };
          }

          const current = getCurrentWeather(data);
          
          if (!current) {
            return {
              ...initialData[index],
              loading: false,
              error: true,
            };
          }

          return {
            city,
            weather: current.weather,
            weatherCode: current.weatherCode,
            temperature: current.temperature,
            humidity: current.humidity,
            location: {
              provinsi: current.location.provinsi,
              kota: current.location.kota,
            },
            loading: false,
            error: false,
          };
        } catch (error) {
          console.error(`Error fetching weather for ${city}:`, error);
          return {
            ...initialData[index],
            loading: false,
            error: true,
          };
        }
      });

      const results = await Promise.all(promises);
      setWeatherData(results);
    }

    fetchAllWeather();
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {weatherData.map((data) => (
        <WeatherCard key={data.city} data={data} />
      ))}
    </div>
  );
}

function WeatherCard({ data }: { data: CityWeather }) {
  if (data.loading) {
    return (
      <div className="p-6 border-2 border-black">
        <div className="flex items-center justify-between mb-4">
          <div className="w-32 h-6 border border-black"></div>
          <div className="w-12 h-12 border border-black"></div>
        </div>
        <div className="space-y-3">
          <div className="w-24 h-8 border border-black"></div>
          <div className="w-full h-4 border border-black"></div>
          <div className="flex gap-3">
            <div className="w-20 h-6 border border-black"></div>
            <div className="w-20 h-6 border border-black"></div>
          </div>
        </div>
      </div>
    );
  }

  if (data.error) {
    return (
      <div className="p-6 border-2 border-black">
        <div className="flex items-center gap-3 mb-3">
          <div className="text-3xl">⚠️</div>
          <div>
            <h3 className="text-xl font-bold uppercase">{data.city}</h3>
            <p className="text-sm">Data tidak tersedia</p>
          </div>
        </div>
        <p className="text-xs">Gagal memuat data cuaca</p>
      </div>
    );
  }

  return (
    <div className="p-6 border-2 border-black hover:bg-black hover:text-white transition-all">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-2xl font-bold uppercase">{data.city}</h3>
          <p className="text-sm">
            {data.location.kota}, {data.location.provinsi}
          </p>
        </div>
        <div className="text-5xl">
          {getWeatherIcon(data.weatherCode)}
        </div>
      </div>

      {/* Weather Info */}
      <div className="space-y-3">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold">
            {data.temperature}°C
          </span>
        </div>

        <p className="text-lg font-bold">
          {data.weather}
        </p>

        <div className="flex items-center gap-4 pt-3 border-t border-current">
          <div className="flex items-center gap-2">
            <span className="text-xl">💧</span>
            <div>
              <p className="text-xs">Kelembaban</p>
              <p className="text-sm font-bold">
                {data.humidity}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-current">
        <p className="text-xs text-center">
          📡 Data dari BMKG
        </p>
      </div>
    </div>
  );
}
