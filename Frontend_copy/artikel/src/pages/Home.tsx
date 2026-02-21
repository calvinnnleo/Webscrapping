// src/pages/Home.tsx

import { useState, useEffect, useRef } from "react";
<<<<<<< HEAD
import { useLocation, Link } from "react-router-dom";
import type { Article } from "@/types/Article";
import { fetchArticles, fetchWeatherAll } from "@/services/articleService";
=======
import { useLocation } from "react-router-dom";
import { mockArticles } from "@/constants/mockArticles";
>>>>>>> origin/calvin
import { ArticleResults } from "@/components/articles/ArticleResults";
import { WeatherBanner } from "@/components/sections/WeatherBanner";
import { FilterSection } from "@/components/sections/FilterSection";
import { SearchSection } from "@/components/sections/SearchSection";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";

<<<<<<< HEAD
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
=======
// ── DIAGONAL SPLIT TOP 5 ──
function DiagonalTop5({ onScrollToArticles }: { onScrollToArticles: () => void }) {
  const topArticles = mockArticles.slice(0, 5);
>>>>>>> origin/calvin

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
<<<<<<< HEAD
=======
        .diag-item:hover {
          background: linear-gradient(135deg, rgba(58,149,66,0.18) 0%, rgba(44,125,50,0.18) 100%) !important;
          transform: translateY(-20px);
        }
>>>>>>> origin/calvin
        .diag-number {
          font-family: 'Montserrat', sans-serif;
          font-size: 5.5rem;
          font-weight: 900;
<<<<<<< HEAD
=======
          color: rgba(26,31,26,0.08);
>>>>>>> origin/calvin
          line-height: 1;
          transition: all 0.5s ease;
          user-select: none;
        }
<<<<<<< HEAD
        .diag-title {
          font-family: 'Plus Jakarta Sans', sans-serif;
=======
        .diag-item:hover .diag-number {
          color: #3A9542;
          display: inline-block;
          transform: scale(1.2);
        }
        .diag-title {
          font-family: 'Montserrat', sans-serif;
>>>>>>> origin/calvin
          font-size: 1rem;
          font-weight: 600;
          color: #1a1f1a;
          line-height: 1.4;
          margin-bottom: 14px;
          min-height: 60px;
        }
        .diag-location {
          font-size: 0.78rem;
<<<<<<< HEAD
=======
          color: #3A9542;
>>>>>>> origin/calvin
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 2px;
        }
<<<<<<< HEAD
=======
        .hero-highlight {
          background: linear-gradient(135deg, #3A9542, #2d6a4f);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
>>>>>>> origin/calvin
        .diag-cta-btn {
          transition: all 0.3s ease;
        }
        .diag-cta-btn:hover {
          background: #3A9542 !important;
          color: white !important;
          box-shadow: 0 8px 24px rgba(58,149,66,0.3);
          transform: translateY(-2px);
        }
<<<<<<< HEAD
=======
        .filter-accordion {
          display: grid;
          transition: grid-template-rows 0.4s cubic-bezier(0.4, 0, 0.2, 1),
                      opacity 0.35s ease;
        }
        .filter-accordion.open {
          grid-template-rows: 1fr;
          opacity: 1;
        }
        .filter-accordion.closed {
          grid-template-rows: 0fr;
          opacity: 0;
        }
        .filter-accordion-inner {
          overflow: hidden;
        }
        .chevron-icon {
          transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .chevron-icon.rotated {
          transform: rotate(180deg);
        }
>>>>>>> origin/calvin
      `}</style>

      <div className="pulse-blob" />

      <div className="relative z-10 w-full max-w-[1600px] px-8 lg:px-16">
        <div className="mb-12 text-center">
          <div
            className="inline-flex items-center gap-2 bg-[#3A9542] text-white text-xs font-bold tracking-widest uppercase px-4 py-1 rounded mb-5"
<<<<<<< HEAD
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
=======
            style={{ fontFamily: "'Montserrat', sans-serif" }}
>>>>>>> origin/calvin
          >
            Berita Relevan
          </div>
          <h1
            className="font-black uppercase leading-none mb-4"
            style={{
<<<<<<< HEAD
              fontFamily: "'Plus Jakarta Sans', sans-serif",
=======
              fontFamily: "'DM Sans', sans-serif",
>>>>>>> origin/calvin
              fontSize: "clamp(4rem, 10vw, 9rem)",
              letterSpacing: "-3px",
              color: "#1a1f1a",
            }}
          >
            TOP 5
          </h1>
          <p
            className="text-lg tracking-[3px] uppercase"
<<<<<<< HEAD
            style={{ color: "#000000", fontWeight: 300, fontFamily: "'Plus Jakarta Sans', sans-serif" }}
=======
            style={{
              color: "#000000",
              fontWeight: 300,
              fontFamily: "'Montserrat', sans-serif",
            }}
>>>>>>> origin/calvin
          >
            Artikel Paling Relevan Minggu Ini
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-0">
<<<<<<< HEAD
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

                <h3 className="diag-title mb-6">{article.title}</h3>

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
                    {article.category.slice(0, 2).map((cat, idx) => (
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
=======
          {topArticles.map((article, index) => (
            <div
              key={article.id}
              className="diag-item relative px-7 py-14 border-r border-black/10 last:border-r-0 cursor-pointer text-center"
              style={{
                background: "linear-gradient(135deg, rgba(0,0,0,0.03) 0%, rgba(0,0,0,0.06) 100%)",
              }}
            >
              <div className="diag-number mb-7">
                {String(index + 1).padStart(2, "0")}
              </div>
              <h3 className="diag-title">{article.title}</h3>
              <div className="flex items-center justify-center gap-1.5">
                <svg className="w-3 h-3 flex-shrink-0" style={{ color: "#3A9542" }}
                  fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd"
                    d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                    clipRule="evenodd"/>
                </svg>
                <p className="diag-location">{article.cabang}</p>
              </div>
            </div>
          ))}
>>>>>>> origin/calvin
        </div>

        <div className="mt-14 flex items-center justify-center">
          <button
            onClick={onScrollToArticles}
<<<<<<< HEAD
            className="diag-cta-btn inline-flex items-center gap-2.5 border-2 border-[#3A9542] text-[#3A9542] font-bold text-xs tracking-widest uppercase px-6 py-2.5 bg-transparent cursor-pointer rounded-lg"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
=======
            className="diag-cta-btn inline-flex items-center gap-2.5 border-2 border-[#3A9542] text-[#3A9542] font-bold text-xs tracking-widest uppercase px-6 py-2.5 bg-transparent cursor-pointer"
            style={{ fontFamily: "'Montserrat', sans-serif" }}
>>>>>>> origin/calvin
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
<<<<<<< HEAD
  // 1. PERBAIKAN: Mengubah HTMLElement menjadi HTMLDivElement agar lebih tepat untuk bungkus <div>
  const articlesRef = useRef<HTMLDivElement>(null);
=======
  const articlesRef = useRef<HTMLElement>(null);
>>>>>>> origin/calvin

  const [selectedCabang, setSelectedCabang] = useState<string>("Semua Cabang");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(12);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const perPageOptions = [6, 8, 12, 20, 30];

<<<<<<< HEAD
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
    fetchArticles({ page: 1, pageSize: 5 })
      .then((res) => setTopArticles(res.articles.slice(0, 5)))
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
=======
  const weatherData = [
    { location: "Balikpapan", temperature: 32, condition: "Cerah Berawan", humidity: 75, wind: 12 },
    { location: "Makassar",   temperature: 30, condition: "Berawan",        humidity: 70, wind: 8  },
    { location: "Medan",      temperature: 28, condition: "Hujan Ringan",   humidity: 85, wind: 15 },
    { location: "Jakarta",    temperature: 31, condition: "Cerah",          humidity: 68, wind: 10 },
    { location: "Surabaya",   temperature: 33, condition: "Panas",          humidity: 72, wind: 6  },
    { location: "Bandung",    temperature: 26, condition: "Sejuk",          humidity: 78, wind: 9  },
  ];
>>>>>>> origin/calvin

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
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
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

<<<<<<< HEAD
  // Client-side multi-category filter on server result (backend only supports 1 tag at a time)
  const filteredArticles = selectedCategories.length > 1
    ? articles.filter((a) => a.category.some((c) => selectedCategories.includes(c)))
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
=======
  const handlePageChange = (page: number) => {
    const total = Math.max(1, Math.ceil(filteredArticles.length / articlesPerPage));
    if (page < 1 || page > total) return;
>>>>>>> origin/calvin
    setCurrentPage(page);
    scrollToArticles();
  };

  const handleResetFilter = () => {
    setSearchQuery("");
    setSelectedCabang("Semua Cabang");
    setSelectedCategories([]);
    setCurrentPage(1);
  };

<<<<<<< HEAD
=======
  const filteredArticles = mockArticles.filter((article) => {
    const matchCabang =
      selectedCabang === "Semua Cabang" || article.cabang === selectedCabang;
    const matchCategory =
      selectedCategories.length === 0 ||
      article.category.some((cat) => selectedCategories.includes(cat));
    const matchSearch =
      searchQuery === "" ||
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.category.some((cat) =>
        cat.toLowerCase().includes(searchQuery.toLowerCase())
      ) ||
      article.cabang.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCabang && matchCategory && matchSearch;
  });

  const totalItems = filteredArticles.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / articlesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * articlesPerPage;
  const paginatedArticles = filteredArticles.slice(startIndex, startIndex + articlesPerPage);

>>>>>>> origin/calvin
  const activeFilterCount =
    (selectedCabang !== "Semua Cabang" ? 1 : 0) + selectedCategories.length;

  return (
    <div className="font-[DM_Sans] bg-[#f9faf7] min-h-screen">

<<<<<<< HEAD
      <DiagonalTop5 topArticles={topArticles} onScrollToArticles={scrollToArticles} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <section
          id="articles"
          className="articles-section mb-20 pt-16"
        >
          
=======
      <DiagonalTop5 onScrollToArticles={scrollToArticles} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <section
          ref={articlesRef}
          id="articles"
          className="articles-section mb-20 scroll-mt-20 pt-16"
        >
>>>>>>> origin/calvin
          <div className="text-center mb-10">
            <span className="inline-block bg-[#3A9542] text-white text-xs font-bold tracking-widest uppercase px-3.5 py-1 rounded mb-3.5">
              Konten Terbaru
            </span>
<<<<<<< HEAD
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#1a1f1a] mb-3 tracking-tight"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Artikel Terbaru
            </h2>
            <p className="text-base text-[#6b7c6b] max-w-2xl mx-auto leading-relaxed" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
=======
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#1a1f1a] mb-3 tracking-tight">
              Artikel Terbaru
            </h2>
            <p className="text-base text-[#6b7c6b] max-w-2xl mx-auto leading-relaxed">
>>>>>>> origin/calvin
              Jelajahi koleksi artikel terbaru kami. Gunakan filter untuk menemukan konten yang
              sesuai dengan kebutuhan Anda
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden bg-white border-2 border-[#d4e8d4] shadow-xl">

<<<<<<< HEAD
            {/* WeatherBanner — uses real BMKG data when loaded, own defaults while loading */}
            <WeatherBanner
              selectedCabang={selectedCabang}
              {...(weatherData.length > 0 ? { weatherData } : {})}
=======
            {/* WeatherBanner — responsive, auto/static sesuai selectedCabang */}
            <WeatherBanner
              weatherData={weatherData}
              selectedCabang={selectedCabang}
>>>>>>> origin/calvin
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
<<<<<<< HEAD
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
                </svg>
                <span className="text-sm font-bold text-[#1a1f1a]"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
=======
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/>
                </svg>
                <span className="text-sm font-bold text-[#1a1f1a]"
                  style={{ fontFamily: "'Montserrat', sans-serif" }}>
>>>>>>> origin/calvin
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
<<<<<<< HEAD
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  borderColor: isFilterOpen ? "#3A9542" : "#d4e8d4",
                  color: isFilterOpen ? "#3A9542" : "#FFFFFF",
                  background: isFilterOpen ? "rgba(58,149,66,0.07)" : "#3A9542",
=======
                  fontFamily: "'Montserrat', sans-serif",
                  borderColor: isFilterOpen ? "#3A9542" : "#d4e8d4",
                  color: isFilterOpen ? "#3A9542" : "#6b7c6b",
                  background: isFilterOpen ? "rgba(58,149,66,0.07)" : "transparent",
>>>>>>> origin/calvin
                }}
              >
                <span className="hidden sm:inline">
                  {isFilterOpen ? "Sembunyikan" : "Tampilkan Filter"}
                </span>
                <span className="sm:hidden">
                  {isFilterOpen ? "Tutup" : "Filter"}
                </span>
                <svg
<<<<<<< HEAD
                  className={`w-3.5 h-3.5 transition-transform duration-300 ${isFilterOpen ? "rotate-180" : "rotate-0"}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round"
                    strokeWidth={2.5} d="M19 9l-7 7-7-7" />
=======
                  className={`w-3.5 h-3.5 chevron-icon ${isFilterOpen ? "rotated" : ""}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round"
                    strokeWidth={2.5} d="M19 9l-7 7-7-7"/>
>>>>>>> origin/calvin
                </svg>
              </button>
            </div>

            {/* Filter Accordion */}
<<<<<<< HEAD
            <div 
              className={`transition-all duration-300 ease-in-out overflow-hidden ${
                isFilterOpen ? "max-h-[1000px] opacity-100 border-b border-[#d4e8d4]" : "max-h-0 opacity-0 border-none"
              }`}
            >
              <div className="p-4 sm:p-6 bg-white">
=======
            <div className={`filter-accordion ${isFilterOpen ? "open" : "closed"}`}>
              <div className="filter-accordion-inner">
>>>>>>> origin/calvin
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

<<<<<<< HEAD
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
=======
            <SearchSection searchQuery={searchQuery} onSearchChange={handleSearchChange} />

            <ArticleResults
              paginatedArticles={paginatedArticles}
              totalItems={totalItems}
>>>>>>> origin/calvin
              searchQuery={searchQuery}
              selectedCabang={selectedCabang}
              selectedCategories={selectedCategories}
              currentPage={safePage}
<<<<<<< HEAD
              totalPages={effectiveTotalPages}
=======
              totalPages={totalPages}
>>>>>>> origin/calvin
              onPageChange={handlePageChange}
              onResetFilter={handleResetFilter}
            />
          </div>
        </section>
<<<<<<< HEAD

=======
>>>>>>> origin/calvin
      </main>

      <ScrollToTopButton />
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> origin/calvin
