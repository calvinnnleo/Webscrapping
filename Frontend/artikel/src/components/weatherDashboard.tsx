import { useState, useEffect } from "react";
import { cabangList } from "@/constants/branches";
import {
  getWeatherByCity,
  getCurrentWeather,
  getWeatherIcon,
} from "@/services/weatherService";
import type { CityWeather } from "@/types/Weather";
import {
  WeatherSkeletonCard,
  WeatherErrorCard,
} from "@/components/shared/WeatherSkeletonCard";

export function WeatherDashboard() {
  const [weatherData, setWeatherData] = useState<CityWeather[]>([]);

  useEffect(() => {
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
        const current = getCurrentWeather(data);

        if (!current) {
          return { ...initialData[index], loading: false, error: true };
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
      } catch {
        return { ...initialData[index], loading: false, error: true };
      }
    });

    Promise.all(promises).then(setWeatherData);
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
  if (data.loading) return <WeatherSkeletonCard />;
  if (data.error) return <WeatherErrorCard cityName={data.city} />;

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
        <div className="text-5xl">{getWeatherIcon(data.weatherCode)}</div>
      </div>

      {/* Temperature & description */}
      <div className="space-y-3">
        <span className="text-4xl font-bold">{data.temperature}°C</span>
        <p className="text-lg font-bold">{data.weather}</p>

        {/* Humidity */}
        <div className="flex items-center gap-4 pt-3 border-t border-current">
          <div className="flex items-center gap-2">
            <span className="text-xl">💧</span>
            <div>
              <p className="text-xs">Kelembaban</p>
              <p className="text-sm font-bold">{data.humidity}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-current">
        <p className="text-xs text-center">📡 Data dari BMKG</p>
      </div>
    </div>
  );
}
