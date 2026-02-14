'use client';

import { useEffect, useState } from 'react';
import { getWeatherByCity, getCurrentWeather, getWeatherIcon } from '@/services/weatherService';
import type { WeatherData, BranchWeather } from '@/types/Weather';

interface WeatherWidgetProps {
  cityName: string;
}

export function WeatherWidget({ cityName }: WeatherWidgetProps) {
  const [weatherData, setWeatherData] = useState<WeatherData | BranchWeather | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchWeather() {
      if (cityName === "Semua Cabang") {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(false);

      try {
        const data = await getWeatherByCity(cityName);
        if (data) {
          setWeatherData(data);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('Error fetching weather:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    fetchWeather();
  }, [cityName]);

  // Jangan render jika "Semua Cabang"
  if (cityName === "Semua Cabang") {
    return null;
  }

  // Loading state
  if (loading) {
    return (
      <div className="p-6 border-2 border-black mb-6">
        <div className="flex items-center justify-between">
          <div className="w-32 h-6 border border-black"></div>
          <div className="w-12 h-12 border border-black"></div>
        </div>
        <div className="mt-4 space-y-3">
          <div className="w-24 h-8 border border-black"></div>
          <div className="w-full h-4 border border-black"></div>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !weatherData) {
    return (
      <div className="p-6 border-2 border-black mb-6">
        <div className="flex items-center gap-3">
          <div className="text-3xl">⚠️</div>
          <div>
            <h3 className="text-xl font-bold">{cityName}</h3>
            <p className="text-sm">Data cuaca tidak tersedia</p>
          </div>
        </div>
      </div>
    );
  }

  const current = getCurrentWeather(weatherData);

  if (!current) {
    return (
      <div className="p-6 border-2 border-black mb-6">
        <p className="text-center">Data cuaca tidak dapat diproses</p>
      </div>
    );
  }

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
        <div className="text-5xl">
          {getWeatherIcon(current.weatherCode)}
        </div>
      </div>

      {/* Weather Info */}
      <div className="space-y-3">
        {/* Temperature */}
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold">
            {current.temperature}°C
          </span>
        </div>

        {/* Weather Description */}
        <p className="text-lg font-bold">
          {current.weather}
        </p>

        {/* Humidity */}
        <div className="flex items-center gap-4 pt-3 border-t border-current">
          <div className="flex items-center gap-2">
            <span className="text-xl">💧</span>
            <div>
              <p className="text-xs">Kelembaban</p>
              <p className="text-sm font-bold">
                {current.humidity}%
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
