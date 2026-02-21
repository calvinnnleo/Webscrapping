import { useParams, useNavigate } from "react-router-dom";
<<<<<<< HEAD
import { useEffect, useState, useCallback } from "react";
import type { Article } from "@/types/Article";
import { fetchArticleById, fetchArticles, fetchWeatherAll } from "@/services/articleService";

=======
import { useEffect } from "react";
import { mockArticles } from "@/constants/mockArticles";
>>>>>>> origin/calvin
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { useArticleScroll } from "./ArticleDetail/hooks";
import { ARTICLE_CONTENT } from "./ArticleDetail/constants";
import { InfoBox, AIBox, MetaBar } from "./ArticleDetail/components";
import { ContentRenderer } from "./ArticleDetail/ContentRenderer";
<<<<<<< HEAD
import { RelatedArticles } from "./ArticleDetail/SectionComponents";
import { WeatherBanner } from "@/components/sections/WeatherBanner"; // Import komponen WeatherBanner

/** Fungsi untuk mapping deskripsi cuaca dari BMKG */
function mapCondition(desc: string | null): string {
  if (!desc) return "Cerah";
  const d = desc.toLowerCase();
  if (d.includes("hujan") || d.includes("rain")) return "Hujan Ringan";
  if (d.includes("berawan") || d.includes("cloud")) return "Cerah Berawan";
  if (d.includes("cerah") || d.includes("clear")) return "Cerah";
  if (d.includes("kabut") || d.includes("fog")) return "Berawan";
  if (d.includes("badai") || d.includes("storm")) return "Hujan Ringan";
  return "Cerah Berawan";
}

const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
  
=======
import { WeatherCard, RelatedArticles } from "./ArticleDetail/SectionComponents";

const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@300;400;500;700&display=swap');
  .display-font { font-family: 'Playfair Display', serif; }
>>>>>>> origin/calvin
  .ai-box::before { content: ''; position: absolute; top: -40px; right: -40px; width: 180px; height: 180px; border-radius: 50%; background: rgba(255,255,255,0.04); }
  .ai-box::after { content: ''; position: absolute; bottom: -60px; left: 40px; width: 260px; height: 260px; border-radius: 50%; background: rgba(255,255,255,0.03); }
  .section-heading::before { content: ''; display: inline-block; width: 5px; height: 1.2em; background: #3A9542; margin-right: 14px; vertical-align: middle; border-radius: 2px; }
  .bullet-item::before { content: '▶'; color: #3A9542; font-size: 10px; margin-right: 12px; flex-shrink: 0; margin-top: 5px; }
  .category-badge { clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%); }
<<<<<<< HEAD
=======
  .weather-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E"); }
>>>>>>> origin/calvin
  #main-navbar { transition: transform 0.3s ease, opacity 0.3s ease; }
  .sticky-nav { transition: box-shadow 0.3s ease, border-color 0.3s ease; }
  .sticky-nav.scrolled { box-shadow: 0 4px 24px rgba(58, 149, 66, 0.15); border-bottom: 1px solid #d4e8d4; }
  @media (max-width: 768px) { .info-box-divider { border-left: none; border-top: 1px solid #d4e8d4; } }
`;

const NotFound = ({ navigate }: { navigate: (path: string) => void }) => (
<<<<<<< HEAD
  <div 
    className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#3A9542] to-[#2a7030]"
    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
  >
=======
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#3A9542] to-[#2a7030]">
>>>>>>> origin/calvin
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

<<<<<<< HEAD
// Tipe data untuk cuaca
type WeatherEntry = { location: string; temperature: number; condition: string; humidity: number; wind: number };

=======
>>>>>>> origin/calvin
export function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isScrolled } = useArticleScroll();

<<<<<<< HEAD
  const [article, setArticle] = useState<Article | undefined>(undefined);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  
  // State untuk data cuaca
  const [weatherData, setWeatherData] = useState<WeatherEntry[]>([]);
=======
  const article = mockArticles.find((a) => a.slug === slug);
>>>>>>> origin/calvin

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

<<<<<<< HEAD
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
            condition: mapCondition(w.weather_desc),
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

=======
>>>>>>> origin/calvin
  if (!article) {
    return <NotFound navigate={navigate} />;
  }

<<<<<<< HEAD
  const relatedArticlesFallback = relatedArticles;
=======
  const relatedArticles = mockArticles
    .filter((a) => a.cabang === article.cabang && a.slug !== article.slug)
    .slice(0, 3);
>>>>>>> origin/calvin

  const infoItems = [
    { label: "Cabang", value: article.cabang },
    { label: "Sumber", value: `Prokal — ${article.cabang}` },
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
<<<<<<< HEAD
    <div 
      className="min-h-screen bg-[#f9faf7]" 
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <style>{STYLE}</style>

      <nav 
        className={`sticky-nav sticky top-0 z-50 bg-[#f9faf7] ${isScrolled ? "scrolled" : ""}`}
      >
=======
    <div className="font-[DM_Sans] min-h-screen bg-[#f9faf7]">
      <style>{STYLE}</style>

      <nav className={`sticky-nav sticky top-0 z-50 bg-white ${isScrolled ? "scrolled" : ""}`}>
>>>>>>> origin/calvin
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center gap-6">
          <button
            onClick={() => navigate("/", { state: { scrollToSection: "articles" } })}
            className="border border-[#3A9542] text-[#3A9542] font-bold text-xs tracking-widest uppercase px-5 py-2 bg-transparent transition-all duration-300 hover:bg-[#3A9542] hover:text-white"
          >
            ← Back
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

        <div className="flex gap-5 mb-10">
          <div className="w-1.5 flex-shrink-0 mt-2 bg-gradient-to-b from-[#3A9542] to-[#5cb85c] rounded" style={{ minHeight: "80px" }} />
<<<<<<< HEAD
          <h1 className="text-5xl md:text-6xl font-black leading-[1.1] tracking-tight text-[#1a1f1a]">
=======
          <h1 className="text-5xl md:text-6xl font-black leading-[1.1] tracking-tight text-[#1a1f1a] display-font">
>>>>>>> origin/calvin
            {article.title}
          </h1>
        </div>

        <InfoBox items={infoItems} />
        <AIBox summary={article.summary} />
        <ContentRenderer blocks={ARTICLE_CONTENT} />

        <div className="text-center mb-10 mt-20">
          <span className="tag-strip inline-block bg-[#3A9542] text-white px-3 py-0.5 text-xs font-bold tracking-widest uppercase mb-3">
            Konten Pilihan
          </span>
<<<<<<< HEAD
          <h2 className="text-4xl font-black mb-3 uppercase tracking-tight text-[#1a1f1a]">
=======
          <h2 className="text-4xl font-black mb-3 uppercase tracking-tight display-font text-[#1a1f1a]">
>>>>>>> origin/calvin
            Informasi Terkait
          </h2>
          <p className="text-lg font-normal text-[#6b7c6b]">
            Cuaca terkini dan artikel lainnya dari{" "}
            <strong className="text-[#3A9542]">{article.cabang}</strong>
          </p>
        </div>

<<<<<<< HEAD
        {/* MENGGUNAKAN WEATHER BANNER DARI HOME */}
        <div className="rounded-2xl overflow-hidden bg-white border-2 border-[#d4e8d4] shadow-xl mb-12">
          <WeatherBanner
            selectedCabang={article.cabang}
            {...(weatherData.length > 0 ? { weatherData } : {})}
          />
        </div>

        <RelatedArticles articles={relatedArticlesFallback} cabang={article.cabang} />
=======
        <WeatherCard cabang={article.cabang} />
        <RelatedArticles articles={relatedArticles} cabang={article.cabang} />
>>>>>>> origin/calvin

        <div className="text-center mt-16 pt-10 border-t-[3px] border-[#e8f5e9]">
          <button
            onClick={() => navigate("/", { state: { scrollToSection: "articles" } })}
            className="inline-flex items-center gap-4 bg-[#3A9542] text-white border-4 border-[#3A9542] font-black text-sm tracking-widest uppercase px-9 py-3 transition-all duration-300 hover:bg-[#2a7030] hover:border-[#2a7030] hover:shadow-lg hover:-translate-y-0.5"
          >
            ← Kembali ke Artikel
          </button>
        </div>
      </div>

      <ScrollToTopButton />
    </div>
  );
<<<<<<< HEAD
}
=======
}

>>>>>>> origin/calvin
