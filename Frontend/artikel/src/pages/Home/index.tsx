// src/pages/Home.tsx

import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useSearchParams, Link } from "react-router-dom";
import type { Article } from "@/types/Article";
import { fetchArticles, fetchWeatherAll } from "@/services/articleService";
import { ArticleResults } from "@/components/articles/ArticleResults";
import { WeatherBanner } from "@/components/sections/WeatherBanner";
import { FilterSection } from "@/components/sections/FilterSection";
import { SearchSection } from "@/components/sections/SearchSection";
import { SummaryBanner } from "@/components/sections/SummaryBanner";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { fetchGlobalSummaries, fetchBranchSummaries, fetchTopRelevantArticles } from "@/services/articleService";
import type { AggregatedSummary } from "@/services/articleService";

/** Map BMKG weather_desc to the condition keys WeatherBanner understands */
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

// ── DIAGONAL SPLIT TOP 5 ──
function DiagonalTop5({ topArticles, onScrollToArticles }: { topArticles: Article[]; onScrollToArticles: () => void }) {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section
      className="relative overflow-hidden min-h-screen flex items-center justify-center py-20"
      style={{ background: "#f9faf7" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;600;800;900&display=swap');

        @keyframes pulse-blob {
          0%, 100% { transform: scale(1); opacity: 0.3; }
          50%       { transform: scale(1.2); opacity: 0.5; }
        }
        .pulse-blob {
          position: absolute;
          top: -50%;
          left: -20%;
          width: 800px;
          height: 800px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(58,149,66,0.12) 0%, transparent 70%);
          animation: pulse-blob 8s ease-in-out infinite;
          pointer-events: none;
        }
        .diag-item {
          clip-path: polygon(0 0, 100% 6%, 100% 100%, 0 94%);
          transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .diag-number {
          font-family: 'Montserrat', sans-serif;
          font-size: 5.5rem;
          font-weight: 900;
          line-height: 1;
          transition: all 0.5s ease;
          user-select: none;
        }
        .diag-title {
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 1rem;
          font-weight: 600;
          color: #1a1f1a;
          line-height: 1.4;
          margin-bottom: 14px;
          min-height: 60px;
        }
        .diag-location {
          font-size: 0.78rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 2px;
        }
        .diag-cta-btn {
          transition: all 0.3s ease;
        }
        .diag-cta-btn:hover {
          background: #3A9542 !important;
          color: white !important;
          box-shadow: 0 8px 24px rgba(58,149,66,0.3);
          transform: translateY(-2px);
        }
      `}</style>

      <div className="pulse-blob" />

      <div className="relative z-10 w-full max-w-[1600px] px-8 lg:px-16">
        <div className="mb-12 text-center">
          <div
            className="inline-flex items-center gap-2 bg-[#3A9542] text-white text-xs font-bold tracking-widest uppercase px-4 py-1 rounded mb-5"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Berita Relevan
          </div>
          <h1
            className="font-black uppercase leading-none mb-4"
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: "clamp(4rem, 10vw, 9rem)",
              letterSpacing: "-3px",
              color: "#1a1f1a",
            }}
          >
            TOP 5
          </h1>
          <p
            className="text-lg tracking-[3px] uppercase"
            style={{ color: "#000000", fontWeight: 300, fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Artikel Paling Relevan Minggu Ini
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-0">
          {topArticles.map((article, index) => {
            const isStay = activeIndex === index;

            return (
              <Link
                key={article.id}
                to={`/article/${article.slug}`}
                onMouseEnter={() => setActiveIndex(index)}
                className="group h-full block diag-item relative px-7 py-14 border-r border-black/10 last:border-r-0 cursor-pointer text-center"
                style={{
                  background: isStay
                    ? "linear-gradient(135deg, rgba(58,149,66,0.18) 0%, rgba(44,125,50,0.18) 100%)"
                    : "linear-gradient(135deg, rgba(0,0,0,0.03) 0%, rgba(0,0,0,0.06) 100%)",
                  transform: isStay ? "translateY(-20px)" : "translateY(0)",
                }}
              >
                <div
                  className="diag-number mb-7"
                  style={{
                    color: isStay ? "#3A9542" : "rgba(26,31,26,0.08)",
                    transform: isStay ? "scale(1.2)" : "scale(1)",
                    display: "inline-block",
                  }}
                >
                  {String(index + 1).padStart(2, "0")}
                </div>

                <h3 className="diag-title mb-4">{article.title}</h3>

                {/* Relevance Score */}
                {article.summaryJson?.spil_score != null && (
                  <div className="mb-3">
                    <div className="inline-flex items-center gap-1.5 bg-white/80 border border-[#3A9542]/20 rounded-full px-3 py-1">
                      <span className="text-xs">🎯</span>
                      <span className="text-xs font-black text-[#3A9542]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                        {Number(article.summaryJson.spil_score).toFixed(1)}
                      </span>
                    </div>
                    {article.summaryJson?.spil_score_reason && (
                      <p className="text-[10px] text-gray-500 mt-1.5 leading-tight italic line-clamp-2"
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                        {article.summaryJson.spil_score_reason}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-col items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <svg className="w-3 h-3 text-[#3A9542]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    <p className="diag-location text-[#3A9542]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                      {article.cabang}
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-center gap-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    {article.category.slice(0, 2).map((cat: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 text-[8px] font-bold uppercase border text-white rounded-sm bg-green-800"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-14 flex items-center justify-center">
          <button
            onClick={onScrollToArticles}
            className="diag-cta-btn inline-flex items-center gap-2.5 border-2 border-[#3A9542] text-[#3A9542] font-bold text-xs tracking-widest uppercase px-6 py-2.5 bg-transparent cursor-pointer rounded-lg"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Lihat Semua Artikel
            <span>↓</span>
          </button>
        </div>
      </div>
    </section>
  );
}

// ── HOME PAGE ──
export function Home() {
  const location = useLocation();
  // 1. PERBAIKAN: Mengubah HTMLElement menjadi HTMLDivElement agar lebih tepat untuk bungkus <div>
  const articlesRef = useRef<HTMLDivElement>(null);

  const [searchParams, setSearchParams] = useSearchParams();

  // Read initial filter state from URL params (restores on Back navigation)
  const [selectedCabang, setSelectedCabang] = useState<string>(
    searchParams.get('cabang') || "Semua Cabang"
  );
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    searchParams.get('categories') ? searchParams.get('categories')!.split(',') : []
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    searchParams.get('q') || ""
  );
  const [currentPage, setCurrentPage] = useState(
    Number(searchParams.get('page')) || 1
  );
  const [articlesPerPage, setArticlesPerPage] = useState(
    Number(searchParams.get('perPage')) || 12
  );
  const [isFilterOpen, setIsFilterOpen] = useState(
    // Auto-open filter panel if any filters are active (e.g. restored from URL)
    !!(searchParams.get('cabang') || searchParams.get('categories') || searchParams.get('q'))
  );

  // Sync filter state → URL search params
  const syncFiltersToUrl = useCallback(() => {
    const params: Record<string, string> = {};
    if (selectedCabang !== 'Semua Cabang') params.cabang = selectedCabang;
    if (selectedCategories.length > 0) params.categories = selectedCategories.join(',');
    if (searchQuery.trim()) params.q = searchQuery.trim();
    if (currentPage > 1) params.page = String(currentPage);
    if (articlesPerPage !== 12) params.perPage = String(articlesPerPage);
    setSearchParams(params, { replace: true });
  }, [selectedCabang, selectedCategories, searchQuery, currentPage, articlesPerPage, setSearchParams]);

  useEffect(() => {
    syncFiltersToUrl();
  }, [syncFiltersToUrl]);

  const perPageOptions = [6, 8, 12, 20, 30];

  // ── Backend: articles (server-side pagination) ──
  const [articles, setArticles] = useState<Article[]>([]);
  const [topArticles, setTopArticles] = useState<Article[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Refetch whenever filter / page / perPage changes
  useEffect(() => {
    const branchArg = selectedCabang !== "Semua Cabang" ? selectedCabang.toLowerCase() : undefined;
    fetchArticles({
      page: currentPage,
      pageSize: articlesPerPage,
      branchId: branchArg,
      search: searchQuery.trim().length >= 2 ? searchQuery.trim() : undefined,
      tag: selectedCategories.length === 1 ? selectedCategories[0] : undefined,
    })
      .then((res) => {
        setArticles(res.articles);
        setTotalItems(res.total);
        setTotalPages(res.totalPages);
      })
      .catch(() => { });
  }, [selectedCabang, searchQuery, currentPage, articlesPerPage, selectedCategories]);

  // Fetch top 5 once for the hero section
  useEffect(() => {
    fetchTopRelevantArticles(5, 7)
      .then((res) => setTopArticles(res))
      .catch(() => { });
  }, []);

  // ── Backend: weather from BMKG (start empty — WeatherBanner uses its own defaults while loading) ──
  type WeatherEntry = { location: string; temperature: number; condition: string; humidity: number; wind: number };
  const [weatherData, setWeatherData] = useState<WeatherEntry[]>([]);

  useEffect(() => {
    fetchWeatherAll()
      .then((list) => {
        if (!list || list.length === 0) return; // keep defaults
        setWeatherData(
          list.map((w: any) => ({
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

  // ── Backend: Aggregated Summaries (Branch / Global) ──
  const [activeSummary, setActiveSummary] = useState<AggregatedSummary | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);

  useEffect(() => {
    setIsSummaryLoading(true);
    if (selectedCabang === "Semua Cabang") {
      fetchGlobalSummaries(1)
        .then(res => setActiveSummary(res.length > 0 ? res[0] : null))
        .catch(() => setActiveSummary(null))
        .finally(() => setIsSummaryLoading(false));
    } else {
      fetchBranchSummaries(selectedCabang, 1)
        .then(res => setActiveSummary(res.length > 0 ? res[0] : null))
        .catch(() => setActiveSummary(null))
        .finally(() => setIsSummaryLoading(false));
    }
  }, [selectedCabang]);

  const scrollToArticles = () => {
    articlesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useEffect(() => {
    if (location.state?.scrollToSection === "articles" && articlesRef.current) {
      setTimeout(() => {
        articlesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [location]);

  const handleCabangChange = (cabang: string) => {
    setSelectedCabang(cabang);
    setCurrentPage(1);
  };

  const handleCategoryToggle = (category: string) => {
    setSelectedCategories((prev: string[]) =>
      prev.includes(category) ? prev.filter((c: string) => c !== category) : [...prev, category]
    );
    setCurrentPage(1);
  };

  const handleCategoryReset = () => {
    setSelectedCategories([]);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handlePerPageChange = (value: number) => {
    setArticlesPerPage(value);
    setCurrentPage(1);
  };

  // Client-side multi-category filter on server result (backend only supports 1 tag at a time)
  const filteredArticles = selectedCategories.length > 1
    ? articles.filter((a: Article) => a.category.some((c: string) => selectedCategories.includes(c)))
    : articles;

  const effectiveTotalItems = selectedCategories.length > 1 ? filteredArticles.length : totalItems;
  const effectiveTotalPages = selectedCategories.length > 1
    ? Math.max(1, Math.ceil(effectiveTotalItems / articlesPerPage))
    : totalPages;
  const safePage = Math.min(currentPage, effectiveTotalPages);
  const paginatedArticles = selectedCategories.length > 1
    ? filteredArticles.slice((safePage - 1) * articlesPerPage, safePage * articlesPerPage)
    : filteredArticles;

  const handlePageChange = (page: number) => {
    if (page < 1 || page > effectiveTotalPages) return;
    setCurrentPage(page);
    scrollToArticles();
  };

  const handleResetFilter = () => {
    setSearchQuery("");
    setSelectedCabang("Semua Cabang");
    setSelectedCategories([]);
    setCurrentPage(1);
  };

  const activeFilterCount =
    (selectedCabang !== "Semua Cabang" ? 1 : 0) + selectedCategories.length;

  return (
    <div className="font-[DM_Sans] bg-[#f9faf7] min-h-screen">

      <DiagonalTop5 topArticles={topArticles} onScrollToArticles={scrollToArticles} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <section
          id="articles"
          className="articles-section mb-20 pt-16"
        >

          <div className="text-center mb-10">
            <span className="inline-block bg-[#3A9542] text-white text-xs font-bold tracking-widest uppercase px-3.5 py-1 rounded mb-3.5">
              Konten Terbaru
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#1a1f1a] mb-3 tracking-tight"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Artikel Terbaru
            </h2>
            <p className="text-base text-[#6b7c6b] max-w-2xl mx-auto leading-relaxed" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Jelajahi koleksi artikel terbaru kami. Gunakan filter untuk menemukan konten yang
              sesuai dengan kebutuhan Anda
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden bg-white border-2 border-[#d4e8d4] shadow-xl">

            {/* WeatherBanner — uses real BMKG data when loaded, own defaults while loading */}
            <WeatherBanner
              selectedCabang={selectedCabang}
              {...(weatherData.length > 0 ? { weatherData } : {})}
            />

            {/* Summary Banner */}
            <SummaryBanner 
              summary={activeSummary}
              isLoading={isSummaryLoading}
              type={selectedCabang === "Semua Cabang" ? "global" : "branch"}
              branchName={selectedCabang !== "Semua Cabang" ? selectedCabang : undefined}
            />

            {/* Filter Toggle Bar */}
            <div
              className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#d4e8d4]"
              style={{ background: "rgba(212,232,212,0.2)" }}
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <svg className="w-4 h-4 text-[#3A9542] flex-shrink-0" fill="none"
                  stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
                </svg>
                <span className="text-sm font-bold text-[#1a1f1a]"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  Filter & Pencarian
                </span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#3A9542] text-white text-xs font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </div>

              <button
                onClick={() => setIsFilterOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest px-3 sm:px-4 py-2 rounded-lg border transition-all duration-200"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  borderColor: isFilterOpen ? "#3A9542" : "#d4e8d4",
                  color: isFilterOpen ? "#3A9542" : "#FFFFFF",
                  background: isFilterOpen ? "rgba(58,149,66,0.07)" : "#3A9542",
                }}
              >
                <span className="hidden sm:inline">
                  {isFilterOpen ? "Sembunyikan" : "Tampilkan Filter"}
                </span>
                <span className="sm:hidden">
                  {isFilterOpen ? "Tutup" : "Filter"}
                </span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-300 ${isFilterOpen ? "rotate-180" : "rotate-0"}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round"
                    strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>

            {/* Filter Accordion */}
            <div
              className={`transition-all duration-300 ease-in-out overflow-hidden ${isFilterOpen ? "max-h-[1000px] opacity-100 border-b border-[#d4e8d4]" : "max-h-0 opacity-0 border-none"
                }`}
            >
              <div className="p-4 sm:p-6 bg-white">
                <FilterSection
                  selectedCabang={selectedCabang}
                  selectedCategories={selectedCategories}
                  articlesPerPage={articlesPerPage}
                  perPageOptions={perPageOptions}
                  onCabangChange={handleCabangChange}
                  onCategoryToggle={handleCategoryToggle}
                  onCategoryReset={handleCategoryReset}
                  onPerPageChange={handlePerPageChange}
                />
              </div>
            </div>

            {/* 2. PERBAIKAN: Membungkus SearchSection dengan <div> yang memiliki ref dan scroll-mt */}
            <div ref={articlesRef} className="scroll-mt-20">
              <SearchSection
                searchQuery={searchQuery}
                onSearchChange={handleSearchChange}
              />
            </div>

            <ArticleResults
              paginatedArticles={paginatedArticles}
              totalItems={effectiveTotalItems}
              searchQuery={searchQuery}
              selectedCabang={selectedCabang}
              selectedCategories={selectedCategories}
              currentPage={safePage}
              totalPages={effectiveTotalPages}
              onPageChange={handlePageChange}
              onResetFilter={handleResetFilter}
            />
          </div>
        </section>

      </main>

      <ScrollToTopButton />
    </div>
  );
}
