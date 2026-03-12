// src/pages/Home.tsx

<<<<<<< HEAD
import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useSearchParams, Link } from "react-router-dom";
=======
import { useState, useEffect, useRef } from "react";
import { useLocation, Link, useSearchParams } from "react-router-dom";
>>>>>>> origin/DesignFinal
import type { Article } from "@/types/Article";
import { fetchArticles, fetchWeatherAll } from "@/services/articleService";
import { ArticleResults } from "@/components/articles/ArticleResults";
import { WeatherBanner } from "@/components/sections/WeatherBanner";
import { WeatherWarningMap } from "@/components/WeatherWarningMap";
import { FilterSection } from "@/components/sections/FilterSection";
import { SearchSection } from "@/components/sections/SearchSection";
import { SummaryBanner } from "@/components/sections/SummaryBanner";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
<<<<<<< HEAD
import { fetchGlobalSummaries, fetchBranchSummaries, fetchTopRelevantArticles } from "@/services/articleService";
import type { AggregatedSummary } from "@/services/articleService";
=======
import { cabangList } from "@/constants/cabang";
import { AIBox } from "@/pages/ArticleDetail/components";

>>>>>>> origin/DesignFinal


// ── DIAGONAL SPLIT TOP 5 ──
function DiagonalTop5({ topArticles, onScrollToArticles }: { topArticles: Article[]; onScrollToArticles: () => void }) {
  return (
    <section
      id="diag-top5-section"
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
            return (
              <Link
                key={article.id}
                to={`/article/${article.slug}`}
                className="group h-full block diag-item relative px-7 py-16 border-r border-black/10 last:border-r-0 cursor-pointer text-center overflow-hidden"
                style={{
                  background: "linear-gradient(135deg, rgba(0,0,0,0.03) 0%, rgba(0,0,0,0.06) 100%)"
                }}
              >
                {/* Number fixed at top left */}
                <div
                  className="diag-number absolute top-4 left-6 z-20"
                  style={{
                    color: "#3A9542",
                    fontSize: "4rem", // Adjusted size to be smaller/static
                    opacity: 0.9,
                  }}
                >
                  {String(index + 1)}
                </div>

<<<<<<< HEAD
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
=======
                {/* Subtle Background Image */}
                {article.image && (
                  <div
                    className="absolute inset-0 z-0 pointer-events-none mix-blend-overlay opacity-30"
                  >
                    <img
                      src={article.image}
                      alt=""
                      className="w-full h-full object-cover filter grayscale"
                      onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                    />
>>>>>>> origin/DesignFinal
                  </div>
                )}

                <h3 className="diag-title mb-6 mt-8 relative z-10">{article.title}</h3>

                <div className="flex flex-col items-center gap-3 relative z-10">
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

// ── CABANG FILTER BAR (above WeatherBanner) ──
function CabangFilterBar({
  selectedCabang,
  onCabangChange,
}: {
  selectedCabang: string;
  onCabangChange: (cabang: string) => void;
}) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [cabangSearchQuery, setCabangSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredCabangList = cabangList.filter((cabang) =>
    cabang.toLowerCase().includes(cabangSearchQuery.toLowerCase())
  );

  const handleCabangChange = (cabang: string) => {
    onCabangChange(cabang);
    setIsDropdownOpen(false);
    setCabangSearchQuery("");
  };

  return (
    <div
      className="px-4 sm:px-6 lg:px-8 py-5 border-b border-[#d4e8d4]"
      style={{ background: "rgba(212,232,212,0.15)", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <h3 className="font-bold text-sm mb-3 text-[#1a1f1a] flex items-center gap-2">
        <svg className="w-4 h-4 text-[#3A9542]" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
        </svg>
        Cabang:
      </h3>

      <div className="relative" ref={dropdownRef}>
        <div
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className={`w-full px-4 py-3 border-2 rounded-lg bg-white cursor-pointer flex justify-between items-center transition-all ${isDropdownOpen
            ? "border-[#3A9542] rounded-b-none"
            : "border-gray-300 hover:border-gray-500"
            }`}
        >
          <span className="text-gray-700 font-medium text-sm">{selectedCabang}</span>
          <span
            className={`transform transition-transform text-gray-500 ${isDropdownOpen ? "rotate-180" : ""
              }`}
          >
            ▼
          </span>
        </div>

        {isDropdownOpen && (
          <div className="absolute z-50 w-full bg-white border-2 border-t-0 border-[#3A9542] rounded-b-lg shadow-xl max-h-96 overflow-y-auto">
            {/* Search Box */}
            <div className="sticky top-0 bg-white p-3 border-b-2 border-gray-200 z-10">
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Cari cabang..."
                  value={cabangSearchQuery}
                  onChange={(e) => setCabangSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-10 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-[#3A9542] text-sm"
                  onClick={(e) => e.stopPropagation()}
                />
                {cabangSearchQuery && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCabangSearchQuery("");
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors"
                    aria-label="Clear search"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Semua Cabang Option */}
            <div
              onClick={(e) => {
                e.stopPropagation();
                handleCabangChange("Semua Cabang");
              }}
              className="flex items-center gap-2 px-3 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer border-b border-gray-200 sticky top-[65px] z-10"
            >
              <input
                type="radio"
                name="cabang-filter"
                checked={selectedCabang === "Semua Cabang"}
                onChange={() => handleCabangChange("Semua Cabang")}
                className="w-4 h-4 cursor-pointer accent-[#3A9542]"
                onClick={(e) => e.stopPropagation()}
              />
              <span className="font-semibold text-sm">Semua Cabang</span>
            </div>

            {/* Options List */}
            <div>
              {filteredCabangList.length > 0 ? (
                filteredCabangList.map((cabang) => (
                  <div
                    key={cabang}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCabangChange(cabang);
                    }}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="radio"
                      name="cabang-filter"
                      checked={selectedCabang === cabang}
                      onChange={() => handleCabangChange(cabang)}
                      className="w-4 h-4 cursor-pointer accent-[#3A9542]"
                      onClick={(e) => e.stopPropagation()}
                    />
                    <label className="cursor-pointer flex-1 text-sm font-medium">
                      {cabang}
                    </label>
                  </div>
                ))
              ) : (
                <div className="px-3 py-4 text-center text-gray-500 text-sm">
                  Tidak ada cabang yang sesuai
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Selected Badge */}
      {selectedCabang !== "Semua Cabang" && (
        <div className="flex flex-wrap gap-2 mt-3">
          <div className="flex items-center gap-2 bg-[#3A9542] text-white px-3 py-1.5 rounded-full text-sm">
            <span>{selectedCabang}</span>
            <button
              onClick={() => handleCabangChange("Semua Cabang")}
              className="hover:opacity-70 font-bold text-lg leading-none"
              aria-label={`Remove ${selectedCabang}`}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── HOME PAGE ──
export function Home() {
  const location = useLocation();
  // 1. PERBAIKAN: Mengubah HTMLElement menjadi HTMLDivElement agar lebih tepat untuk bungkus <div>
  const articlesRef = useRef<HTMLDivElement>(null);

  const [searchParams, setSearchParams] = useSearchParams();

<<<<<<< HEAD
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
=======
  // Read state from URL or use defaults
  const currentPage = parseInt(searchParams.get("page") || "1", 10);
  const articlesPerPage = parseInt(searchParams.get("perPage") || "12", 10);

  // Create helper to update URL params
  const updateUrlParams = (changes: Record<string, any>) => {
    const newParams = new URLSearchParams(searchParams);

    // Clear page if it's implicitly reset
    if (changes.page === 1) {
      newParams.delete("page");
    } else if (changes.page) {
      newParams.set("page", String(changes.page));
    }

    if (changes.perPage === 12) {
      newParams.delete("perPage");
    } else if (changes.perPage) {
      newParams.set("perPage", String(changes.perPage));
    }

    if (changes.cabang !== undefined) {
      if (changes.cabang === "Semua Cabang" || changes.cabang === "") {
        newParams.delete("cabang");
      } else {
        newParams.set("cabang", changes.cabang);
      }
    }

    if (changes.categories !== undefined) {
      newParams.delete("category");
      changes.categories.forEach((c: string) => newParams.append("category", c));
    }

    if (changes.search !== undefined) {
      if (!changes.search) {
        newParams.delete("search");
      } else {
        newParams.set("search", changes.search);
      }
    }

    setSearchParams(newParams, { replace: true });
  };

  const [selectedCabang, setSelectedCabang] = useState<string>(searchParams.get("cabang") || "Semua Cabang");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(searchParams.getAll("category"));
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get("search") || "");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
>>>>>>> origin/DesignFinal

  const perPageOptions = [6, 8, 12, 20, 30];

  // ── Backend: articles (server-side pagination) ──
  const [articles, setArticles] = useState<Article[]>([]);
  const [topArticles, setTopArticles] = useState<Article[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Refetch whenever filter / page / perPage changes
  useEffect(() => {
    const branchArg = selectedCabang !== "Semua Cabang" ? selectedCabang.toLowerCase() : undefined;

    // Separate "Relevan SPIL" from regular tag categories
    const isSpilRelevant = selectedCategories.includes("Relevan SPIL");
    const tagCategories = selectedCategories.filter((c) => c !== "Relevan SPIL");

    fetchArticles({
      page: currentPage,
      pageSize: articlesPerPage,
      branchId: branchArg,
      search: searchQuery.trim().length >= 2 ? searchQuery.trim() : undefined,
      tag: tagCategories.length === 1 ? tagCategories[0] : undefined,
      spilRelevant: isSpilRelevant || undefined,
    })
      .then((res) => {
        setArticles(res.articles);
        setTotalItems(res.total);
        setTotalPages(res.totalPages);
      })
      .catch(() => { });
  }, [selectedCabang, searchQuery, currentPage, articlesPerPage, selectedCategories]);

  // Fetch top 5 once for the hero section (highest SPIL Relevance)
  useEffect(() => {
<<<<<<< HEAD
    fetchTopRelevantArticles(5, 7)
      .then((res) => setTopArticles(res))
=======
    fetchArticles({ page: 1, pageSize: 5, sortBy: "spil_relevance" })
      .then((res) => setTopArticles(res.articles.slice(0, 5)))
>>>>>>> origin/DesignFinal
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
            condition: w.weather_desc || "Cerah",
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
    updateUrlParams({ page: 1, cabang });
  };

  const handleCategoryToggle = (category: string) => {
    let newCategories: string[];
    setSelectedCategories((prev: string[]) => {
      newCategories = prev.includes(category) ? prev.filter((c: string) => c !== category) : [...prev, category];
      return newCategories;
    });
    // Need a tiny timeout or just use the local val to update URL correctly
    setTimeout(() => {
      updateUrlParams({ page: 1, categories: newCategories });
    }, 0);
  };

  const handleCategoryReset = () => {
    setSelectedCategories([]);
    updateUrlParams({ page: 1, categories: [] });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    updateUrlParams({ page: 1, search: value });
  };

  const handlePerPageChange = (value: number) => {
    updateUrlParams({ page: 1, perPage: value });
  };

  // Client-side multi-category filter on server result (backend only supports 1 tag at a time)
  // "Relevan SPIL" is handled server-side, so exclude it from client-side tag filtering
  const tagCategories = selectedCategories.filter((c) => c !== "Relevan SPIL");
  const filteredArticles = tagCategories.length > 1
    ? articles.filter((a: Article) => a.category.some((c: string) => tagCategories.includes(c)))
    : articles;

  const effectiveTotalItems = tagCategories.length > 1 ? filteredArticles.length : totalItems;
  const effectiveTotalPages = tagCategories.length > 1
    ? Math.max(1, Math.ceil(effectiveTotalItems / articlesPerPage))
    : totalPages;
  const safePage = Math.min(currentPage, effectiveTotalPages);
  const paginatedArticles = tagCategories.length > 1
    ? filteredArticles.slice((safePage - 1) * articlesPerPage, safePage * articlesPerPage)
    : filteredArticles;

  const handlePageChange = (page: number) => {
    if (page < 1 || page > effectiveTotalPages) return;
    updateUrlParams({ page });
    scrollToArticles();
  };

  const handleResetFilter = () => {
    setSearchQuery("");
    setSelectedCabang("Semua Cabang");
    setSelectedCategories([]);
    updateUrlParams({ page: 1, search: "", cabang: "Semua Cabang", categories: [] });
  };

  const activeFilterCount =
    (selectedCabang !== "Semua Cabang" ? 1 : 0) + selectedCategories.length;

  return (
    <div className="bg-[#f9faf7] min-h-screen font-sans" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>

      <DiagonalTop5 topArticles={topArticles} onScrollToArticles={scrollToArticles} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <section
          id="articles"
          className="articles-section mb-20 pt-16"
        >

          <div className="text-center mb-10">
            <span className="inline-block bg-[#3A9542] text-white text-xs font-bold tracking-widest uppercase px-3.5 py-1 rounded mb-3.5"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Konten Terbaru
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#1a1f1a] mb-3 tracking-tight"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Informasi Terbaru
            </h2>
            <p className="text-base text-[#6b7c6b] max-w-2xl mx-auto leading-relaxed" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Jelajahi koleksi <span className="font-bold">informasi</span> dan <span className="font-bold">artikel</span> terbaru. Gunakan <span className="font-bold">filter</span> untuk menemukan konten yang
              sesuai dengan kebutuhan Anda
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden bg-white border-2 border-[#d4e8d4] shadow-xl">

            {/* Filter Cabang — di atas WeatherBanner */}
            <CabangFilterBar
              selectedCabang={selectedCabang}
              onCabangChange={handleCabangChange}
            />

            {/* Penjelasan klik cuaca → detail cabang */}
            <div
              className="flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-2.5 border-b border-[#d4e8d4]"
              style={{ background: "rgba(58,149,66,0.04)", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              <svg className="w-4 h-4 text-[#3A9542] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-[#6b7c6b] leading-relaxed">
                <span className="font-semibold text-[#3A9542]">Tips:</span> <span className="font-bold">Tekan cuaca cabang untuk melihat halaman detail cabang tersebut</span>
              </p>
            </div>

            {/* WeatherBanner — uses real BMKG data when loaded, own defaults while loading */}
            <WeatherBanner
              selectedCabang={selectedCabang}
              {...(weatherData.length > 0 ? { weatherData } : {})}
            />

<<<<<<< HEAD
            {/* Summary Banner */}
            <SummaryBanner 
              summary={activeSummary}
              isLoading={isSummaryLoading}
              type={selectedCabang === "Semua Cabang" ? "global" : "branch"}
              branchName={selectedCabang !== "Semua Cabang" ? selectedCabang : undefined}
            />
=======
            {/* BMKG Warning Map */}
            <WeatherWarningMap selectedCabang={selectedCabang} />

            {/* Global AI Summary (Placeholder for now) */}
            <div className="border-b border-[#d4e8d4] bg-[#f7fbf7] px-4 sm:px-6 lg:px-8 py-8">
              <div className="flex items-center gap-2 mb-6">
                <h2 className="text-xl md:text-2xl font-black text-[#1e5023] tracking-wide"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  RINGKASAN AI SEMUA CABANG SPIL
                </h2>
                <div className="h-5 w-1 bg-[#3A9542] rounded-full ml-1" />
              </div>

              <div className="pb-4">
                <AIBox
                  summary="Ringkasan AI belum tersedia. Ringkasan keseluruhan akan muncul setelah proses summarization berjalan."
                />
              </div>
            </div>
>>>>>>> origin/DesignFinal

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
                  <span
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#3A9542] text-white text-xs font-bold"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", paddingTop: "1px" }}
                  >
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
                  selectedCategories={selectedCategories}
                  articlesPerPage={articlesPerPage}
                  perPageOptions={perPageOptions}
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
