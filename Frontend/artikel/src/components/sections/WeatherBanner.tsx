import { useState, useEffect } from "react";

interface WeatherData {
  location: string;
  temperature: number;
  condition: string;
  humidity: number;
}

interface Props {
  weatherData: WeatherData[];
  selectedCabang: string;
}

export function WeatherBanner({ weatherData, selectedCabang }: Props) {
  const [currentWeatherIndex, setCurrentWeatherIndex] = useState(0);

  // Auto-slide weather setiap 5 detik - HANYA jika "Semua Cabang"
  useEffect(() => {
    if (selectedCabang === "Semua Cabang") {
      const interval = setInterval(() => {
        setCurrentWeatherIndex((prev) => (prev + 1) % weatherData.length);
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [selectedCabang, weatherData.length]);

  // Update weather index saat cabang berubah
  useEffect(() => {
    if (selectedCabang !== "Semua Cabang") {
      const index = weatherData.findIndex(
        (weather) => weather.location === selectedCabang
      );
      if (index !== -1) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCurrentWeatherIndex(index);
      }
    }
  }, [selectedCabang, weatherData]);

  const currentWeather = weatherData[currentWeatherIndex];
  const displayLocation = selectedCabang === "Semua Cabang" 
    ? currentWeather.location 
    : selectedCabang;

  return (
    <div className="bg-gradient-to-br from-gray-900 to-gray-700 px-6 md:px-10 py-6 md:py-8 text-white relative overflow-hidden">
      {/* Decorative Circle */}
      <div className="absolute -top-20 -right-10 w-64 h-64 bg-white opacity-5 rounded-full"></div>
      
      {/* Animated Weather Content */}
      <div 
        key={selectedCabang === "Semua Cabang" ? currentWeatherIndex : selectedCabang} 
        className="relative z-10 grid md:grid-cols-[1fr_auto] gap-6 md:gap-8 items-center animate-fade-in"
      >
        {/* Left: Location & Temperature */}
        <div className="flex flex-col">
          <div className="text-2xl md:text-3xl font-bold mb-1">
            {displayLocation.toUpperCase()}
          </div>
          <div className="text-xs md:text-sm opacity-90 mb-4 md:mb-6">Indonesia</div>
          
          <div className="text-5xl md:text-6xl font-bold leading-none mb-2">
            {currentWeather.temperature}°C
          </div>
          <div className="text-base md:text-lg opacity-95">{currentWeather.condition}</div>
        </div>

        {/* Right: Icon & Humidity */}
        <div className="flex flex-col items-center gap-3 md:gap-4">
          {/* Weather Icon - Emoji */}
          <div className="text-6xl md:text-7xl opacity-90">⛅</div>
          
          {/* Humidity Card */}
          <div className="bg-white bg-opacity-20 backdrop-blur-md rounded-xl px-4 md:px-6 py-2 md:py-3 flex items-center gap-2 md:gap-3">
            {/* Droplet Emoji */}
            <div className="text-2xl md:text-3xl">💧</div>
            <div className="flex flex-col">
              <span className="text-xs text-black opacity-90">Kelembaban</span>
              <span className="text-xl md:text-2xl font-bold text-black">
                {currentWeather.humidity}%
              </span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Data Source */}
      <div className="relative z-10 text-center mt-4 md:mt-5 text-xs opacity-80 flex items-center justify-center gap-2">
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z" />
          <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z" />
          <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z" />
        </svg>
        Data dari BMKG
      </div>

      {/* Indicator Dots - HANYA tampil saat "Semua Cabang" */}
      {selectedCabang === "Semua Cabang" && (
        <div className="relative z-10 flex justify-center gap-2 mt-4">
          {weatherData.map((_, index) => (
            <div
              key={index}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentWeatherIndex
                  ? "bg-white w-6"
                  : "bg-white bg-opacity-40"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
