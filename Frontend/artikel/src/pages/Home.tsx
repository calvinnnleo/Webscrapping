// src/pages/Home.tsx

import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "react-router-dom"; 
import { mockArticles } from "@/constants/mockArticles";
import { ArticleResults } from "@/components/articles/ArticleResults";
import { WeatherBanner } from "@/components/sections/WeatherBanner";
import { FilterSection } from "@/components/sections/FilterSection";
import { SearchSection } from "@/components/sections/SearchSection";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";

// ── DIAGONAL SPLIT TOP 5 ──
function DiagonalTop5({ onScrollToArticles }: { onScrollToArticles: () => void }) {
  const topArticles = mockArticles.slice(0, 5);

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
        .diag-item:hover {
          background: linear-gradient(135deg, rgba(58,149,66,0.18) 0%, rgba(44,125,50,0.18) 100%) !important;
          transform: translateY(-20px);
        }
        .diag-number {
          font-family: 'Montserrat', sans-serif;
          font-size: 5.5rem;
          font-weight: 900;
          color: rgba(26,31,26,0.08);
          line-height: 1;
          transition: all 0.5s ease;
          user-select: none;
        }
        .diag-item:hover .diag-number {
          color: #3A9542;
          display: inline-block;
          transform: scale(1.2);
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
          color: #3A9542;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 2px;
        }
        .hero-highlight {
          background: linear-gradient(135deg, #3A9542, #2d6a4f);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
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
            style={{
              color: "#000000",
              fontWeight: 300,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            Artikel Paling Relevan Minggu Ini
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-0">
          {topArticles.map((article, index) => (
            <Link
              key={article.id}
              to={`/article/${article.slug}`}
              className="group h-full block diag-item relative px-7 py-14 border-r border-black/10 last:border-r-0 cursor-pointer text-center"
              style={{
                background: "linear-gradient(135deg, rgba(0,0,0,0.03) 0%, rgba(0,0,0,0.06) 100%)",
              }}
            >
              {/* 1. Angka tetap di atas */}
              <div className="diag-number mb-7">
                {String(index + 1).padStart(2, "0")}
              </div>

              {/* 2. Judul sebagai fokus utama */}
              <h3 className="diag-title mb-6">{article.title}</h3>

              {/* 3. Container Bawah (Lokasi & Kategori) */}
              <div className="flex flex-col items-center gap-3">
                
                {/* Lokasi dengan Icon */}
                <div className="flex items-center gap-1.5">
                  <svg className="w-3 h-3 text-[#3A9542]" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  <p className="diag-location text-[10px] font-bold tracking-widest text-gray-500" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    {article.cabang}
                  </p>
                </div>

                {/* Kategori di paling bawah */}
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
          ))}
        </div>

        <div className="mt-14 flex items-center justify-center">
          <button
            onClick={onScrollToArticles}
            className="diag-cta-btn inline-flex items-center gap-2.5 border-2 border-[#3A9542] text-[#3A9542] font-bold text-xs tracking-widest uppercase px-6 py-2.5 bg-transparent cursor-pointer"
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
  const articlesRef = useRef<HTMLElement>(null);

  const [selectedCabang, setSelectedCabang] = useState<string>("Semua Cabang");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(12);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const perPageOptions = [6, 8, 12, 20, 30];

  const weatherData = [
    { location: "Balikpapan", temperature: 32, condition: "Cerah Berawan", humidity: 75, wind: 12 },
    { location: "Makassar",   temperature: 30, condition: "Berawan",        humidity: 70, wind: 8  },
    { location: "Medan",      temperature: 28, condition: "Hujan Ringan",   humidity: 85, wind: 15 },
    { location: "Jakarta",    temperature: 31, condition: "Cerah",          humidity: 68, wind: 10 },
    { location: "Surabaya",   temperature: 33, condition: "Panas",          humidity: 72, wind: 6  },
    { location: "Bandung",    temperature: 26, condition: "Sejuk",          humidity: 78, wind: 9  },
  ];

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

  const handlePageChange = (page: number) => {
    const total = Math.max(1, Math.ceil(filteredArticles.length / articlesPerPage));
    if (page < 1 || page > total) return;
    setCurrentPage(page);
    scrollToArticles();
  };

  const handleResetFilter = () => {
    setSearchQuery("");
    setSelectedCabang("Semua Cabang");
    setSelectedCategories([]);
    setCurrentPage(1);
  };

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

  const activeFilterCount =
    (selectedCabang !== "Semua Cabang" ? 1 : 0) + selectedCategories.length;

  return (
    <div className="font-[DM_Sans] bg-[#f9faf7] min-h-screen">

      <DiagonalTop5 onScrollToArticles={scrollToArticles} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <section
          ref={articlesRef}
          id="articles"
          className="articles-section mb-20 scroll-mt-20 pt-16"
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

            {/* WeatherBanner — responsive, auto/static sesuai selectedCabang */}
            <WeatherBanner
              weatherData={weatherData}
              selectedCabang={selectedCabang}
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
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/>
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
                  className={`w-3.5 h-3.5 chevron-icon ${isFilterOpen ? "rotated" : ""}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round"
                    strokeWidth={2.5} d="M19 9l-7 7-7-7"/>
                </svg>
              </button>
            </div>

            {/* Filter Accordion */}
            <div className={`filter-accordion ${isFilterOpen ? "open" : "closed"}`}>
              <div className="filter-accordion-inner">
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

            <SearchSection searchQuery={searchQuery} onSearchChange={handleSearchChange} />

            <ArticleResults
              paginatedArticles={paginatedArticles}
              totalItems={totalItems}
              searchQuery={searchQuery}
              selectedCabang={selectedCabang}
              selectedCategories={selectedCategories}
              currentPage={safePage}
              totalPages={totalPages}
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
