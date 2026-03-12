import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import type { Article } from "@/types/Article";
import { fetchArticleById, fetchArticles, fetchWeatherAll } from "@/services/articleService";
import { saveViewHistory } from "@/utils/history";

import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { useArticleScroll } from "./hooks";
import { InfoBox, AIBox, MetaBar } from "./components";
import { RelatedArticles } from "./SectionComponents";
import { WeatherBanner } from "@/components/sections/WeatherBanner";



const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
  
  .ai-box::before { content: ''; position: absolute; top: -40px; right: -40px; width: 180px; height: 180px; border-radius: 50%; background: rgba(255,255,255,0.04); }
  .ai-box::after { content: ''; position: absolute; bottom: -60px; left: 40px; width: 260px; height: 260px; border-radius: 50%; background: rgba(255,255,255,0.03); }
  .section-heading::before { content: ''; display: inline-block; width: 5px; height: 1.2em; background: #3A9542; margin-right: 14px; vertical-align: middle; border-radius: 2px; }
  .bullet-item::before { content: '▶'; color: #3A9542; font-size: 10px; margin-right: 12px; flex-shrink: 0; margin-top: 5px; }
  .category-badge { clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%); }
  #main-navbar { transition: transform 0.3s ease, opacity 0.3s ease; }
  .sticky-nav { transition: box-shadow 0.3s ease, border-color 0.3s ease; }
  .sticky-nav.scrolled { box-shadow: 0 4px 24px rgba(58, 149, 66, 0.15); border-bottom: 1px solid #d4e8d4; }
  @media (max-width: 768px) { .info-box-divider { border-left: none; border-top: 1px solid #d4e8d4; } }
`;

const NotFound = ({ navigate }: { navigate: (path: string) => void }) => (
  <div
    className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#3A9542] to-[#2a7030]"
    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
  >
    <div className="text-center text-white px-8 py-16 border-4 border-white/30 bg-white/10 backdrop-blur-sm">
      <p className="text-8xl mb-6">🌿</p>
      <h1 className="text-4xl font-black mb-4 uppercase tracking-widest">Artikel Tidak Ditemukan</h1>
      <p className="text-green-200 mb-8 text-lg">Halaman yang kamu cari tidak tersedia</p>
      <button
        onClick={() => navigate("/")}
        className="px-8 py-3 bg-white text-green-800 font-black uppercase tracking-widest hover:bg-green-100 transition-all"
      >
        ← Kembali
      </button>
    </div>
  </div>
);

// Tipe data untuk cuaca
type WeatherEntry = { location: string; temperature: number; condition: string; humidity: number; wind: number };

export function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isScrolled } = useArticleScroll();

  const [article, setArticle] = useState<Article | undefined>(undefined);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  // State untuk data cuaca
  const [weatherData, setWeatherData] = useState<WeatherEntry[]>([]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const loadArticle = useCallback(async () => {
    if (!slug) {
      setLoading(false);
      return;
    }

    const match = slug.match(/-(\d+)$/);
    const id = match ? parseInt(match[1], 10) : NaN;

    if (isNaN(id)) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const art = await fetchArticleById(id);
      setArticle(art ?? undefined);
      if (art) {
        saveViewHistory(art.id);
        const res = await fetchArticles({ pageSize: 6, branchId: art.cabang });
        setRelatedArticles(res.articles.filter((a) => a.id !== art.id).slice(0, 3));
      }
    } catch {
      setArticle(undefined);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadArticle();
  }, [loadArticle]);

  // Fetch data cuaca dari API
  useEffect(() => {
    fetchWeatherAll()
      .then((list) => {
        if (!list || list.length === 0) return;
        setWeatherData(
          list.map((w) => ({
            location: w.city || w.branch_id,
            temperature: w.temperature ?? 30,
            condition: w.weather_desc || "Cerah",
            humidity: w.humidity ?? 75,
            wind: w.wind_speed ?? 0,
          }))
        );
      })
      .catch(() => { });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f9faf7]">
        <div className="w-10 h-10 border-4 border-[#3A9542] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!article) {
    return <NotFound navigate={navigate} />;
  }

  const relatedArticlesFallback = relatedArticles;

  const formatSource = (sourceId?: string, cabang?: string) => {
    if (!sourceId) return cabang ? `Prokal — ${cabang}` : "Pusat";
    return sourceId
      .split(/[_-]/)
      .map((w) => {
        const lower = w.toLowerCase();
        if (lower === 'kaltim') return 'Kaltim';
        if (lower === 'bpp') return 'Balikpapan';
        if (lower === 'mks') return 'Makassar';
        if (lower === 'mdn') return 'Medan';
        return w.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(' ');
  };

  const infoItems = [
    { label: "Cabang", value: article.cabang },
<<<<<<< HEAD
    { label: "Sumber", value: article.source_id || article.cabang, url: article.url },
=======
    { label: "Sumber", value: formatSource(article.source_id, article.cabang) },
>>>>>>> origin/DesignFinal
    {
      label: "Diterbitkan",
      value: new Date(article.publishedAt).toLocaleDateString("id-ID", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    },
  ];

  return (
    <div
      className="min-h-screen bg-[#f9faf7]"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <style>{STYLE}</style>

      <nav
        className={`sticky-nav sticky top-0 z-50 bg-[#f9faf7] ${isScrolled ? "scrolled" : ""}`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center gap-6">
          <button
<<<<<<< HEAD
            onClick={() => navigate(-1)}
=======
            onClick={() => {
              if (window.history.state && window.history.state.idx > 0) {
                navigate(-1);
              } else {
                navigate("/?page=1", { state: { scrollToSection: "articles" } });
              }
            }}
>>>>>>> origin/DesignFinal
            className="border border-[#3A9542] text-[#3A9542] font-bold text-xs tracking-widest uppercase px-5 py-2 bg-transparent transition-all duration-300 hover:bg-[#3A9542] hover:text-white"
          >
            Back
          </button>
          <div className="flex items-center gap-2 text-sm font-medium text-[#6b7c6b]">
            <a href="/" className="text-[#3A9542] hover:text-[#3A9542] transition">
              Home
            </a>
            <span className="text-[#c8d8c8]">/</span>
            <span className="text-[#1a1f1a]">Artikel</span>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <MetaBar article={article} />
        <div className="border-t border-[#d4e8d4] mb-7" />

        <div className="flex gap-4 sm:gap-5 mb-8 sm:mb-10">
          <div className="w-1.5 flex-shrink-0 mt-1.5 sm:mt-2 bg-gradient-to-b from-[#3A9542] to-[#5cb85c] rounded" style={{ minHeight: "60px" }} />
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.2] lg:leading-[1.1] tracking-tight text-[#1a1f1a]">
            {article.title}
          </h1>
        </div>

        <InfoBox items={infoItems} />
<<<<<<< HEAD
        <AIBox summary={article.summary} summaryJson={article.summaryJson} summaryStatus={article.summaryStatus} />
=======
        <AIBox summary={article.summary} summary_json={article.summary_json} summarizedAt={article.summarized_at} />

        {/* BUTTON LIHAT KONTEN ASLI (DI ATAS KONTEN ASLI) */}
        {article.url && (
          <div className="flex mb-8">
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 bg-[#3A9542] text-white border-2 border-[#3A9542] font-black text-xs md:text-sm tracking-widest uppercase px-6 py-2.5 transition-all duration-300 hover:bg-[#2a7030] hover:border-[#2a7030] hover:shadow-lg hover:-translate-y-0.5 rounded-lg"
            >
              Lihat Konten Asli
            </a>
          </div>
        )}

        <ContentRenderer
          blocks={
            article.content
              ? article.content
                .split(/\n+/)
                .filter((p) => p.trim() !== "")
                .map((text) => ({ type: "paragraph", content: text } as any))
              : []
          }
        />
>>>>>>> origin/DesignFinal

        <div className="text-center mb-10 mt-20">
          <span className="tag-strip inline-block bg-[#3A9542] text-white px-3 py-0.5 text-xs font-bold tracking-widest uppercase mb-3">
            Konten Pilihan
          </span>
          <h2 className="text-4xl font-black mb-3 uppercase tracking-tight text-[#1a1f1a]">
            Informasi Terkait
          </h2>
          <p className="text-lg font-normal text-[#6b7c6b]">
            Cuaca terkini dan artikel lainnya dari{" "}
            <strong className="text-[#3A9542]">{article.cabang}</strong>
          </p>
        </div>

        {/* MENGGUNAKAN WEATHER BANNER DARI HOME */}
        <div className="rounded-2xl overflow-hidden bg-white border-2 border-[#d4e8d4] shadow-xl mb-12">
          <WeatherBanner
            selectedCabang={article.cabang}
            {...(weatherData.length > 0 ? { weatherData } : {})}
          />
        </div>

        <RelatedArticles articles={relatedArticlesFallback} cabang={article.cabang} />
<<<<<<< HEAD

        <div className="text-center mt-16 pt-10 border-t-[3px] border-[#e8f5e9]">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-4 bg-[#3A9542] text-white border-4 border-[#3A9542] font-black text-sm tracking-widest uppercase px-9 py-3 transition-all duration-300 hover:bg-[#2a7030] hover:border-[#2a7030] hover:shadow-lg hover:-translate-y-0.5"
          >
            ← Kembali ke Artikel
          </button>
        </div>
=======
>>>>>>> origin/DesignFinal
      </div>

      <ScrollToTopButton />
    </div>
  );
}
