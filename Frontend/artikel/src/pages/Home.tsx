import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { mockArticles } from "@/constants/mockArticles";
import { TopArticleCard } from "@/components/articles/TopArticleCard";
import { ArticleResults } from "@/components/articles/ArticleResults";
import { WeatherBanner } from "@/components/sections/WeatherBanner";
import { FilterSection } from "@/components/sections/FilterSection";
import { SearchSection } from "@/components/sections/SearchSection";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";

export function Home() {
  const location = useLocation();
  const articlesRef = useRef<HTMLElement>(null);

  // State Management
  const [selectedCabang, setSelectedCabang] = useState<string>("Semua Cabang");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(12);

  const perPageOptions = [6, 8, 12, 20, 30];

  // Weather data untuk semua cabang
  const weatherData = [
    { location: "Balikpapan", temperature: 32, condition: "Cerah Berawan", humidity: 75 },
    { location: "Makassar", temperature: 30, condition: "Berawan", humidity: 70 },
    { location: "Medan", temperature: 28, condition: "Hujan Ringan", humidity: 85 },
    { location: "Jakarta", temperature: 31, condition: "Cerah", humidity: 68 },
    { location: "Surabaya", temperature: 33, condition: "Panas", humidity: 72 },
    { location: "Bandung", temperature: 26, condition: "Sejuk", humidity: 78 },
  ];

  // Scroll to articles section
  useEffect(() => {
    if (location.state?.scrollToSection === "articles" && articlesRef.current) {
      setTimeout(() => {
        articlesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [location]);

  // Handler Functions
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
    const totalPages = Math.max(1, Math.ceil(filteredArticles.length / articlesPerPage));
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    articlesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleResetFilter = () => {
    setSearchQuery("");
    setSelectedCabang("Semua Cabang");
    setSelectedCategories([]);
    setCurrentPage(1);
  };

  // Filter Articles
  const filteredArticles = mockArticles.filter((article) => {
    const matchCabang =
      selectedCabang === "Semua Cabang" || article.cabang === selectedCabang;

    // Match Category - Support both array and string (backward compatibility)
    const matchCategory =
      selectedCategories.length === 0 ||
      article.category.some(cat => selectedCategories.includes(cat));

    // Match Search - Search in title, summary, categories, and cabang
    const matchSearch =
      searchQuery === "" ||
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.category.some(cat => cat.toLowerCase().includes(searchQuery.toLowerCase())) ||
      article.cabang.toLowerCase().includes(searchQuery.toLowerCase());

    return matchCabang && matchCategory && matchSearch;
  });

  // Pagination
  const totalItems = filteredArticles.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / articlesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * articlesPerPage;
  const paginatedArticles = filteredArticles.slice(
    startIndex,
    startIndex + articlesPerPage
  );

  const topArticles = mockArticles.slice(0, 5);

  return (
    <main className="max-w-7xl mx-auto px-4 py-20">
      {/* SECTION 1: TOP 5 */}
      <section className="mb-24">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">TOP 5</h2>
          <div className="w-24 h-1 mx-auto mb-8 bg-gray-300" />
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {topArticles.map((article, index) => (
            <TopArticleCard
              key={article.id}
              number={index + 1}
              title={article.title}
              cabang={article.cabang}
            />
          ))}
        </div>
      </section>

      {/* SECTION 2: ARTIKEL TERBARU */}
      <section ref={articlesRef} id="articles" className="mb-24">
        {/* Title - Centered */}
        <div className="text-center mb-10">
          <h2 className="text-4xl font-bold mb-4">ARTIKEL TERBARU</h2>
          <div className="w-24 h-1 mx-auto mb-4 bg-gray-300" />
          <p className="text-xl text-gray-600">Filter dan cari artikel berdasarkan preferensi Anda</p>
        </div>

        {/* COMBINED SECTION: WEATHER + FILTER + SEARCH + ARTICLES */}
        <div className="rounded-2xl overflow-hidden shadow-lg border-2 border-gray-200">
          {/* Weather Banner - Auto-slide berdasarkan selectedCabang */}
          <WeatherBanner 
            weatherData={weatherData} 
            selectedCabang={selectedCabang} 
          />

          {/* Filter Section */}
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

          {/* Search Section */}
          <SearchSection 
            searchQuery={searchQuery} 
            onSearchChange={handleSearchChange}
          />

          {/* Articles Results */}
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

      <ScrollToTopButton />
    </main>
  );
}
