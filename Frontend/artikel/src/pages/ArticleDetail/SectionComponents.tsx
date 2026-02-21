import type { Article } from "@/types/Article";
import { ArticleCard } from "@/components/articles/ArticleCard";
<<<<<<< HEAD

import { useState, useEffect } from "react";
import { fetchWeatherByBranch } from "@/services/articleService";

// Branch name → branch_id mapping
const BRANCH_ID_MAP: Record<string, string> = {
  "Balikpapan": "balikpapan",
  "Makassar": "makassar",
  "Medan": "medan",
};

const WeatherCard = ({ cabang }: { cabang: string }) => {
  const [temp, setTemp] = useState<number | null>(null);
  const [cond, setCond] = useState<string>("Cerah Berawan");
  const [humidity, setHumidity] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const branchId = BRANCH_ID_MAP[cabang] || cabang.toLowerCase();
    fetchWeatherByBranch(branchId)
      .then((w) => {
        if (!w) return;
        setTemp(w.temperature);
        setCond(w.weather_desc || "Cerah Berawan");
        setHumidity(w.humidity);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [cabang]);

  return (
    <div className="weather-card text-white p-10 mb-14 bg-gradient-to-l from-[#2a7030] to-[#1a5020] relative">
      <h3 className="text-xl font-black mb-8 flex items-center gap-3 uppercase tracking-tight relative z-10">
        <span className="w-10 h-10 flex items-center justify-center rounded-full text-xl bg-white/15">
          🌤️
        </span>
        Prakiraan Cuaca — {cabang}
      </h3>

      <div className="grid md:grid-cols-3 gap-6 items-center relative z-10 p-6 bg-white/8 border border-white/12">
        <div className="text-center">
          <div className="text-8xl mb-2">⛅</div>
          <p className="text-green-300 text-sm font-bold uppercase tracking-wider">{cabang}</p>
        </div>

        <div>
          <div className="text-7xl font-black leading-none">
            {loaded && temp !== null ? `${temp}°C` : "—"}
          </div>
          <div className="text-xl mt-2 font-bold text-green-200">{cond}</div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 p-3 bg-white/10">
            <span className="text-2xl">💧</span>
            <div>
              <div className="text-xs text-green-300 font-bold uppercase tracking-wider">Kelembapan</div>
              <div className="text-lg font-black">{loaded && humidity !== null ? `${humidity}%` : "—"}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-white/10">
            <span className="text-2xl">💨</span>
            <div>
              <div className="text-xs text-green-300 font-bold uppercase tracking-wider">Angin</div>
              <div className="text-lg font-black">—</div>
            </div>
          </div>
          <p className="text-xs text-center mt-1 font-medium uppercase tracking-wider text-white/40">
            Data dari BMKG
          </p>
        </div>
      </div>
    </div>
  );
};


=======
import { WEATHER_STATS } from "./constants";

const WeatherCard = ({ cabang }: { cabang: string }) => (
  <div className="weather-card text-white p-10 mb-14 bg-gradient-to-l from-[#2a7030] to-[#1a5020] relative">
    <h3 className="text-xl font-black mb-8 flex items-center gap-3 uppercase tracking-tight relative z-10">
      <span className="w-10 h-10 flex items-center justify-center rounded-full text-xl bg-white/15">
        🌤️
      </span>
      Prakiraan Cuaca — {cabang}
    </h3>

    <div className="grid md:grid-cols-3 gap-6 items-center relative z-10 p-6 bg-white/8 border border-white/12">
      <div className="text-center">
        <div className="text-8xl mb-2">⛅</div>
        <p className="text-green-300 text-sm font-bold uppercase tracking-wider">{cabang}</p>
      </div>

      <div>
        <div className="text-7xl font-black leading-none">31°C</div>
        <div className="text-xl mt-2 font-bold text-green-200">Cerah Berawan</div>
      </div>

      <div className="flex flex-col gap-3">
        {WEATHER_STATS.map((stat) => (
          <div key={stat.label} className="flex items-center gap-3 p-3 bg-white/10">
            <span className="text-2xl">{stat.icon}</span>
            <div>
              <div className="text-xs text-green-300 font-bold uppercase tracking-wider">{stat.label}</div>
              <div className="text-lg font-black">{stat.value}</div>
            </div>
          </div>
        ))}
        <p className="text-xs text-center mt-1 font-medium uppercase tracking-wider text-white/40">
          Data dari BMKG
        </p>
      </div>
    </div>
  </div>
);
>>>>>>> origin/calvin

const RelatedArticles = ({ articles, cabang }: { articles: Article[]; cabang: string }) => (
  <div className="mb-16">
    <h3 className="text-2xl font-black mb-8 uppercase tracking-tight display-font flex items-center gap-3 text-[#1a1f1a]">
      <span className="w-1.5 h-8 inline-block bg-[#3A9542]" />
      Artikel Terkait dari {cabang}
    </h3>

    {articles.length > 0 ? (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    ) : (
      <div className="text-center py-16 border-2 border-dashed border-[#c8e6c9] bg-[#f0faf0]">
        <p className="text-xl font-bold uppercase tracking-wide text-[#3A9542]">
          Belum ada artikel lain dari {cabang}
        </p>
      </div>
    )}
  </div>
);

export { WeatherCard, RelatedArticles };
