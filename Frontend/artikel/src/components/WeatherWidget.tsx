import { useEffect, useState } from "react";
import { getWeatherByCity, getCurrentWeather, getWeatherIcon } from "@/services/weatherService";
import type { NormalisedWeather } from "@/types/Weather";
import {
  WeatherSkeletonCard,
  WeatherErrorCard,
} from "@/components/shared/WeatherSkeletonCard";

interface WeatherWidgetProps {
  cityName: string;
}

export function WeatherWidget({ cityName }: WeatherWidgetProps) {
  const [current, setCurrent] = useState<NormalisedWeather | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (cityName === "Semua Cabang") {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(false);

    getWeatherByCity(cityName)
      .then((data) => {
        if (cancelled) return;
        const normalised = getCurrentWeather(data);
        if (normalised) {
          setCurrent(normalised);
        } else {
          setError(true);
        }
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cityName]);

  if (cityName === "Semua Cabang") return null;
  if (loading) return <WeatherSkeletonCard />;
  if (error || !current) return <WeatherErrorCard cityName={cityName} />;

  return (
    <div className="p-6 border-2 border-black hover:bg-black hover:text-white transition-all">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-2xl font-bold uppercase">{cityName}</h3>
          <p className="text-sm">
            {current.location.kota}, {current.location.provinsi}
          </p>
        </div>
        <div className="text-5xl">{getWeatherIcon(current.weatherCode)}</div>
      </div>

      {/* Temperature & description */}
      <div className="space-y-3">
        <span className="text-4xl font-bold">{current.temperature}°C</span>
        <p className="text-lg font-bold">{current.weather}</p>

        {/* Humidity */}
        <div className="flex items-center gap-4 pt-3 border-t border-current">
          <div className="flex items-center gap-2">
            <span className="text-xl">💧</span>
            <div>
              <p className="text-xs">Kelembaban</p>
              <p className="text-sm font-bold">{current.humidity}%</p>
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
