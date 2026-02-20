// src/components/sections/WeatherBanner.tsx

import { useState, useEffect, useRef } from "react";

interface WeatherData {
  location: string;
  temperature: number;
  condition: string;
  humidity: number;
  wind: number;
}

interface WeatherCardProps {
  data: WeatherData;
  index: number;
  isActive: boolean;
  onClick: () => void;
}

interface WeatherBannerProps {
  selectedCabang?: string;
  weatherData?: WeatherData[];
}

const defaultWeatherData: WeatherData[] = [
  { location: "Balikpapan", temperature: 32, condition: "Cerah Berawan", humidity: 75, wind: 12 },
  { location: "Makassar",   temperature: 30, condition: "Berawan",        humidity: 70, wind: 8  },
  { location: "Medan",      temperature: 28, condition: "Hujan Ringan",   humidity: 85, wind: 15 },
  { location: "Jakarta",    temperature: 31, condition: "Cerah",          humidity: 68, wind: 10 },
  { location: "Surabaya",   temperature: 33, condition: "Panas",          humidity: 72, wind: 6  },
  { location: "Bandung",    temperature: 26, condition: "Sejuk",          humidity: 78, wind: 9  },
];

const conditionConfig: Record<string, { icon: React.ReactNode; bg: string }> = {
  "Cerah Berawan": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <circle cx="32" cy="26" r="12" fill="#FFD700" opacity="0.9"/>
        <ellipse cx="28" cy="42" rx="14" ry="8" fill="white" opacity="0.8"/>
        <ellipse cx="38" cy="44" rx="10" ry="7" fill="white" opacity="0.7"/>
        <circle cx="32" cy="26" r="8" fill="#FFE44D"/>
      </svg>
    ),
    bg: "rgba(58,149,66,0.08)",
  },
  "Berawan": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <ellipse cx="24" cy="38" rx="16" ry="10" fill="white" opacity="0.9"/>
        <ellipse cx="36" cy="40" rx="14" ry="9" fill="white" opacity="0.8"/>
        <ellipse cx="30" cy="34" rx="12" ry="9" fill="white" opacity="0.85"/>
      </svg>
    ),
    bg: "rgba(58,149,66,0.08)",
  },
  "Hujan Ringan": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <ellipse cx="32" cy="30" rx="18" ry="11" fill="white" opacity="0.85"/>
        <line x1="24" y1="46" x2="22" y2="54" stroke="#6ab870" strokeWidth="2.5" strokeLinecap="round"/>
        <line x1="32" y1="44" x2="30" y2="52" stroke="#6ab870" strokeWidth="2.5" strokeLinecap="round"/>
        <line x1="40" y1="46" x2="38" y2="54" stroke="#6ab870" strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
    ),
    bg: "rgba(58,149,66,0.08)",
  },
  "Cerah": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <circle cx="32" cy="32" r="13" fill="#FFD700" opacity="0.95"/>
        {[0,45,90,135,180,225,270,315].map((deg, i) => (
          <line key={i}
            x1={32 + 16 * Math.cos((deg * Math.PI) / 180)}
            y1={32 + 16 * Math.sin((deg * Math.PI) / 180)}
            x2={32 + 22 * Math.cos((deg * Math.PI) / 180)}
            y2={32 + 22 * Math.sin((deg * Math.PI) / 180)}
            stroke="#FFD700" strokeWidth="2.5" strokeLinecap="round" opacity="0.8"
          />
        ))}
      </svg>
    ),
    bg: "rgba(58,149,66,0.08)",
  },
  "Panas": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <circle cx="32" cy="32" r="14" fill="#FF6B35" opacity="0.9"/>
        {[0,45,90,135,180,225,270,315].map((deg, i) => (
          <line key={i}
            x1={32 + 17 * Math.cos((deg * Math.PI) / 180)}
            y1={32 + 17 * Math.sin((deg * Math.PI) / 180)}
            x2={32 + 24 * Math.cos((deg * Math.PI) / 180)}
            y2={32 + 24 * Math.sin((deg * Math.PI) / 180)}
            stroke="#FF8C42" strokeWidth="2.5" strokeLinecap="round" opacity="0.7"
          />
        ))}
      </svg>
    ),
    bg: "rgba(58,149,66,0.06)",
  },
  "Sejuk": {
    icon: (
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <circle cx="32" cy="32" r="10" fill="#93C5FD" opacity="0.9"/>
        {[0,60,120,180,240,300].map((deg, i) => (
          <line key={i}
            x1={32} y1={32}
            x2={32 + 20 * Math.cos((deg * Math.PI) / 180)}
            y2={32 + 20 * Math.sin((deg * Math.PI) / 180)}
            stroke="#BFDBFE" strokeWidth="2" strokeLinecap="round"
          />
        ))}
      </svg>
    ),
    bg: "rgba(58,149,66,0.06)",
  },
};

// ── Weather Card ──
function WeatherCard({ data, index, isActive, onClick }: WeatherCardProps) {
  const config = conditionConfig[data.condition] ?? conditionConfig["Cerah"];

  return (
    <div
      onClick={onClick}
      className="relative flex-shrink-0 cursor-pointer transition-transform duration-500"
      style={{
        width: "clamp(155px, 26vw, 220px)",
        transform: isActive ? "scale(1.05)" : "scale(1)",
      }}
    >
      <style>{`
        @keyframes float-card-${index} {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-4px); }
        }
        @keyframes shimmer {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .card-float-${index} {
          animation: float-card-${index} ${4 + index * 0.3}s ease-in-out infinite;
          animation-delay: ${index * 0.2}s;
        }
      `}</style>

      <div
        className={`card-float-${index} relative rounded-2xl overflow-hidden border transition-all duration-500`}
        style={{
          background: isActive
            ? "linear-gradient(135deg, #1e5023, #2d7534, #3A9542)"  /* dark → primary */
            : "linear-gradient(135deg, rgba(255,255,255,0.95), rgba(236,248,237,0.95))",
          borderColor: isActive
            ? "rgba(106,184,112,0.5)"   /* #6ab870 */
            : "rgba(163,212,167,0.4)",  /* #a3d4a7 */
          boxShadow: isActive
            ? "0 20px 60px rgba(58,149,66,0.4), 0 0 0 1px rgba(106,184,112,0.3)"
            : "0 4px 20px rgba(0,0,0,0.06)",
        }}
      >
        {isActive && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
            <div style={{
              position: "absolute", top: 0, left: 0,
              width: "60%", height: "100%",
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)",
              animation: "shimmer 3s ease-in-out infinite",
            }}/>
          </div>
        )}

        <div className="p-3 sm:p-4 lg:p-5">
          {/* Location */}
          <div className="flex items-center gap-1 mb-3">
            <svg className="w-2.5 h-2.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor"
              style={{ color: isActive ? "#a3d4a7" : "#3A9542" }}>
              <path fillRule="evenodd"
                d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                clipRule="evenodd"/>
            </svg>
            <span className="font-bold tracking-widest uppercase truncate"
              style={{
                fontFamily: "'Montserrat', sans-serif",
                fontSize: "clamp(0.55rem, 1.1vw, 0.7rem)",
                color: isActive ? "#a3d4a7" : "#2d7534",
              }}>
              {data.location}
            </span>
          </div>

          {/* Icon + Temp */}
          <div className="flex items-center gap-2 mb-3">
            <div className="flex-shrink-0 drop-shadow-lg"
              style={{
                width: "clamp(32px, 5.5vw, 56px)",
                height: "clamp(32px, 5.5vw, 56px)",
              }}>
              {config.icon}
            </div>
            <div className="min-w-0">
              <div className="font-black leading-none"
                style={{
                  fontFamily: "'Montserrat', sans-serif",
                  fontSize: "clamp(1.4rem, 3vw, 2.4rem)",
                  color: isActive ? "#f0faf1" : "#1e5023",
                }}>
                {data.temperature}°
              </div>
              <div className="font-semibold mt-0.5 truncate"
                style={{
                  fontSize: "clamp(0.55rem, 1vw, 0.75rem)",
                  color: isActive ? "#a3d4a7" : "#3A9542",
                }}>
                {data.condition}
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-xl px-2 py-1.5"
              style={{ background: isActive ? "rgba(0,0,0,0.2)" : "rgba(58,149,66,0.07)" }}>
              <div className="font-semibold mb-0.5"
                style={{
                  fontSize: "clamp(0.5rem, 0.9vw, 0.7rem)",
                  color: isActive ? "#a3d4a7" : "#3A9542",
                }}>
                💧 Lembap
              </div>
              <div className="font-bold"
                style={{
                  fontSize: "clamp(0.6rem, 1.1vw, 0.875rem)",
                  color: isActive ? "white" : "#1e5023",
                }}>
                {data.humidity}%
              </div>
            </div>
            <div className="rounded-xl px-2 py-1.5"
              style={{ background: isActive ? "rgba(0,0,0,0.2)" : "rgba(58,149,66,0.07)" }}>
              <div className="font-semibold mb-0.5"
                style={{
                  fontSize: "clamp(0.5rem, 0.9vw, 0.7rem)",
                  color: isActive ? "#a3d4a7" : "#3A9542",
                }}>
                💨 Angin
              </div>
              <div className="font-bold"
                style={{
                  fontSize: "clamp(0.6rem, 1.1vw, 0.875rem)",
                  color: isActive ? "white" : "#1e5023",
                }}>
                {data.wind} km/h
              </div>
            </div>
          </div>
        </div>

        {/* Active bottom bar */}
        {isActive && (
          <div className="absolute bottom-0 left-0 right-0 h-1"
            style={{ background: "linear-gradient(90deg, #6ab870, #3A9542, #6ab870)" }}/>
        )}
      </div>
    </div>
  );
}

// ── Weather Banner ──
export function WeatherBanner({
  selectedCabang = "Semua Cabang",
  weatherData = defaultWeatherData,
}: WeatherBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [time, setTime] = useState(new Date());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isAutoRotate = selectedCabang === "Semua Cabang";

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (isAutoRotate) {
      intervalRef.current = setInterval(() => {
        setActiveIndex((prev) => (prev + 1) % weatherData.length);
      }, 3000);
    } else {
      const idx = weatherData.findIndex((w) => w.location === selectedCabang);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveIndex(idx !== -1 ? idx : 0);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [selectedCabang, isAutoRotate, weatherData]);

  const handleCardClick = (i: number) => {
    setActiveIndex(i);
    if (isAutoRotate && intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => {
        setActiveIndex((prev) => (prev + 1) % weatherData.length);
      }, 3000);
    }
  };

  const active = weatherData[activeIndex] ?? weatherData[0];
  const timeStr = time.toLocaleTimeString("id-ID", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const dateStr = time.toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;600;700;800;900&display=swap');

        @keyframes pulse-ring {
          0%   { transform: scale(1); opacity: 0.5; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes ticker-scroll {
          0%   { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .weather-scroll-container {
          overflow-x: auto;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .weather-scroll-container::-webkit-scrollbar { display: none; }
        .ticker-inner {
          display: flex;
          width: max-content;
          animation: ticker-scroll 30s linear infinite;
        }
        .ticker-inner:hover { animation-play-state: paused; }
      `}</style>

      <div
        className="relative overflow-hidden"
        style={{
          /* Background gradient berbasis #3A9542 */
          background: "linear-gradient(135deg, #0d2e10 0%, #163d19 40%, #1e5023 70%, #2d7534 100%)",
          fontFamily: "'Montserrat', sans-serif",
        }}
      >
        {/* Grid pattern */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: `
            linear-gradient(rgba(58,149,66,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(58,149,66,0.06) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}/>

        {/* Glow orbs */}
        <div className="absolute pointer-events-none" style={{
          top: "-80px", right: "10%",
          width: "300px", height: "300px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(58,149,66,0.2) 0%, transparent 70%)",
        }}/>
        <div className="absolute pointer-events-none" style={{
          bottom: "-60px", left: "5%",
          width: "250px", height: "250px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(58,149,66,0.14) 0%, transparent 70%)",
        }}/>

        {/* ── Header bar ── */}
        <div
          className="relative flex flex-wrap items-center justify-between gap-y-2 gap-x-4 px-4 sm:px-6 lg:px-8 py-3 border-b"
          style={{ borderColor: "rgba(58,149,66,0.2)" }}
        >
          {/* Left */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Pulse dot */}
            <div className="relative w-2.5 h-2.5 flex-shrink-0">
              <div className="absolute inset-0 rounded-full"
                style={{ background: "#3A9542", animation: "pulse-ring 1.5s ease-out infinite" }}/>
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#6ab870" }}/>
            </div>

            <span className="font-bold uppercase hidden sm:block"
              style={{ color: "#6ab870", letterSpacing: "3px", fontSize: "0.7rem" }}>
              Cuaca Real-Time
            </span>
            <span className="font-bold uppercase sm:hidden"
              style={{ color: "#6ab870", letterSpacing: "2px", fontSize: "0.65rem" }}>
              Cuaca
            </span>

            <span className="px-2 py-0.5 rounded font-bold text-xs"
              style={{ background: "rgba(58,149,66,0.2)", color: "#3A9542", letterSpacing: "1px" }}>
              LIVE
            </span>

            {/* Mode badge */}
            <span className="hidden md:inline px-2 py-0.5 rounded font-bold"
              style={{
                fontSize: "0.6rem",
                letterSpacing: "1px",
                background: isAutoRotate
                  ? "rgba(58,149,66,0.15)"
                  : "rgba(255,255,255,0.1)",
                color: isAutoRotate ? "#6ab870" : "#a3d4a7",
              }}>
              {isAutoRotate ? "🔄 AUTO" : `📍 ${selectedCabang}`}
            </span>
          </div>

          {/* Right */}
          <div className="flex items-center gap-3 sm:gap-5">
            {/* Date + time — desktop */}
            <div className="text-right hidden md:block">
              <div style={{ fontSize: "0.65rem", color: "rgba(163,212,167,0.65)" }}>
                {dateStr}
              </div>
              <div className="font-black"
                style={{
                  color: "#a3d4a7",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: "clamp(0.8rem, 1.5vw, 1rem)",
                }}>
                {timeStr}
              </div>
            </div>

            {/* Time — mobile */}
            <div className="md:hidden">
              <div className="font-black text-sm"
                style={{ color: "#a3d4a7", fontVariantNumeric: "tabular-nums" }}>
                {timeStr}
              </div>
            </div>

            <div className="w-px h-7 hidden sm:block"
              style={{ background: "rgba(58,149,66,0.25)" }}/>

            {/* Active location highlight */}
            <div className="flex items-center gap-1.5">
              <div style={{
                width: "clamp(22px, 3.5vw, 32px)",
                height: "clamp(22px, 3.5vw, 32px)",
                flexShrink: 0,
              }}>
                {conditionConfig[active.condition]?.icon}
              </div>
              <div>
                <div className="hidden sm:block"
                  style={{ fontSize: "0.6rem", color: "rgba(163,212,167,0.65)" }}>
                  {isAutoRotate ? "Sekarang" : "Terpilih"}
                </div>
                <div className="font-bold"
                  style={{
                    color: "#f0faf1",
                    fontSize: "clamp(0.65rem, 1.4vw, 0.875rem)",
                  }}>
                  {active.location} · {active.temperature}°C
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Cards scroll ── */}
        <div className="weather-scroll-container px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6">
          <div className="flex gap-3 sm:gap-4">
            {weatherData.map((data, i) => (
              <WeatherCard
                key={data.location}
                data={data}
                index={i}
                isActive={i === activeIndex}
                onClick={() => handleCardClick(i)}
              />
            ))}
          </div>
        </div>

        {/* ── Progress dots ── */}
        {isAutoRotate && (
          <div className="flex items-center justify-center gap-1.5 pb-3">
            {weatherData.map((_, i) => (
              <button
                key={i}
                onClick={() => handleCardClick(i)}
                className="rounded-full transition-all duration-300"
                style={{
                  width: i === activeIndex ? "20px" : "6px",
                  height: "6px",
                  background: i === activeIndex
                    ? "linear-gradient(90deg, #6ab870, #3A9542)"
                    : "rgba(58,149,66,0.3)",
                }}
              />
            ))}
          </div>
        )}

        {/* ── Ticker strip ── */}
        <div
          className="relative overflow-hidden border-t"
          style={{
            borderColor: "rgba(58,149,66,0.2)",
            background: "rgba(0,0,0,0.3)",
            height: "32px",
          }}
        >
          <div className="ticker-inner flex items-center h-full">
            {[...weatherData, ...weatherData].map((d, i) => (
              <div key={i}
                className="flex items-center gap-1.5 px-4 sm:px-6 h-full border-r"
                style={{ borderColor: "rgba(58,149,66,0.15)", whiteSpace: "nowrap" }}>
                <span className="font-bold"
                  style={{ fontSize: "0.62rem", color: "#6ab870", letterSpacing: "1px" }}>
                  {d.location}
                </span>
                <span style={{ fontSize: "0.62rem", color: "rgba(163,212,167,0.5)" }}>·</span>
                <span className="font-black"
                  style={{ fontSize: "0.62rem", color: "#a3d4a7" }}>
                  {d.temperature}°C
                </span>
                <span className="hidden sm:inline"
                  style={{ fontSize: "0.62rem", color: "rgba(163,212,167,0.45)" }}>
                  {d.condition}
                </span>
                <span className="px-1.5 py-0.5 rounded"
                  style={{
                    background: "rgba(58,149,66,0.15)",
                    color: "#3A9542",
                    fontSize: "0.58rem",
                  }}>
                  💧{d.humidity}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default WeatherBanner;
