import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { cabangList } from "@/constants/cabang";
import { categories } from "@/constants/categories";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { TopArticleCard } from "@/components/articles/TopArticleCard";
import { WeatherWidget } from "@/components/WeatherWidget";
import { WeatherDashboard } from "@/components/weatherDashboard";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { fetchArticles, type PaginatedArticles } from "@/services/articleService";
import type { Article } from "@/types/Article";

// Fallback mock data so the UI is never completely empty
import { mockArticles } from "@/constants/mockArticles";

const ITEMS_PER_PAGE = 6;

export function Home() {
  const location = useLocation();
  const articlesRef = useRef<HTMLElement>(null);

  // Filters
  const [selectedCabang, setSelectedCabang] = useState<string>("Semua Cabang");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);

  // Data from API
  const [articles, setArticles] = useState<Article[]>([]);
  const [topArticles, setTopArticles] = useState<Article[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMock, setUsingMock] = useState(false);

  // Scroll to articles section if navigated from article detail
  useEffect(() => {
    if (location.state?.scrollToSection === "articles" && articlesRef.current) {
      setTimeout(() => {
        articlesRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    }
  }, [location]);

  // Fetch top 5 articles on mount
  useEffect(() => {
    (async () => {
      try {
        const result = await fetchArticles({ page: 1, pageSize: 5 });
        setTopArticles(result.articles);
      } catch {
        // fallback
        setTopArticles(mockArticles.slice(0, 5));
      }
    })();
  }, []);

  // Main fetch – triggered by filter/search/page changes
  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Build params
      const tag =
        selectedCategories.length === 1 ? selectedCategories[0] : undefined;

      const result: PaginatedArticles = await fetchArticles({
        page: currentPage,
        pageSize: ITEMS_PER_PAGE,
        branchId:
          selectedCabang !== "Semua Cabang" ? selectedCabang : undefined,
        tag,
        search: searchQuery || undefined,
      });

      let filtered = result.articles;

      // Client‑side multi‑category filter (API only supports single tag)
      if (selectedCategories.length > 1) {
        filtered = filtered.filter((a) => {
          const categoryMatch = selectedCategories.includes(a.category);
          const tagMatch = a.tags && a.tags.some((t) => selectedCategories.includes(t));
          return categoryMatch || tagMatch;
        });
      }

      setArticles(filtered);
      setTotalItems(result.total);
      setTotalPages(result.totalPages);
      setUsingMock(false);
    } catch (err) {
      console.warn("API unavailable, falling back to mock data", err);

      // Client-side filtering on mock data
      let filtered = mockArticles.filter((article) => {
        const matchCabang =
          selectedCabang === "Semua Cabang" ||
          article.cabang === selectedCabang;

        // Support both array and string category (backward compatibility)
        const articleCategories = Array.isArray(article.category) 
          ? article.category 
          : [article.category];
        
        const matchCategory =
          selectedCategories.length === 0 ||
          articleCategories.some(cat => selectedCategories.includes(cat));

        const matchSearch =
          !searchQuery ||
          article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          article.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
          articleCategories.some(cat => cat.toLowerCase().includes(searchQuery.toLowerCase())) ||
          article.cabang.toLowerCase().includes(searchQuery.toLowerCase());

        return matchCabang && matchCategory && matchSearch;
      });

      const total = filtered.length;
      const tp = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
      const safePage = Math.min(currentPage, tp);
      const start = (safePage - 1) * ITEMS_PER_PAGE;

      setArticles(filtered.slice(start, start + ITEMS_PER_PAGE));
      setTotalItems(total);
      setTotalPages(tp);
      setUsingMock(true);
      setError("Backend tidak tersedia – menampilkan data contoh.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, selectedCabang, selectedCategories, searchQuery]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  // Handlers
  const handleCabangChange = (cabang: string) => {
    setSelectedCabang(cabang);
    setCurrentPage(1);
  };

  const handleCategoryToggle = (category: string) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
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

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    articlesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleResetAllFilters = () => {
    setSearchQuery("");
    setSelectedCabang("Semua Cabang");
    setSelectedCategories([]);
    setCurrentPage(1);
  };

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
              slug={article.slug}
            />
          ))}
        </div>
      </section>

      {/* SECTION 2: ARTIKEL TERBARU */}
      <section ref={articlesRef} id="articles" className="mb-24">
        <div className="text-center mb-10">
          <h2 className="text-4xl font-bold mb-4">ARTIKEL TERBARU</h2>
          <div className="w-24 h-1 mx-auto mb-4 bg-gray-300" />
          <p className="text-xl text-gray-600">
            Filter dan cari artikel berdasarkan preferensi Anda
          </p>
        </div>

        {/* WEATHER WIDGET - TAMPIL SESUAI CABANG */}
        {selectedCabang !== "Semua Cabang" && (
          <div className="mb-8">
            <WeatherWidget cityName={selectedCabang} />
          </div>
        )}

        {/* FILTER CABANG */}
        <div className="mb-6">
          <label className="block text-sm font-semibold mb-3 uppercase tracking-wide">
            Filter Cabang
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => handleCabangChange("Semua Cabang")}
              className={`px-5 py-2.5 border-2 rounded-lg font-semibold transition-all ${
                selectedCabang === "Semua Cabang"
                  ? "bg-black text-white border-black"
                  : "border-gray-300 hover:border-black"
              }`}
            >
              Semua Cabang
            </button>
            {cabangList.map((cabang) => (
              <button
                key={cabang}
                onClick={() => handleCabangChange(cabang)}
                className={`px-5 py-2.5 border-2 rounded-lg font-semibold transition-all ${
                  selectedCabang === cabang
                    ? "bg-black text-white border-black"
                    : "border-gray-300 hover:border-black"
                }`}
              >
                {cabang}
              </button>
            ))}
          </div>
        </div>

        {/* FILTER KATEGORI */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-semibold uppercase tracking-wide">
              Filter Kategori
            </label>
            {selectedCategories.length > 0 && (
              <button
                onClick={handleCategoryReset}
                className="text-sm text-blue-600 hover:underline font-medium"
              >
                Reset Kategori
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => handleCategoryToggle(category)}
                className={`px-5 py-2.5 border-2 rounded-lg font-semibold transition-all ${
                  selectedCategories.includes(category)
                    ? "bg-black text-white border-black"
                    : "border-gray-300 hover:border-black"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* SEARCH BAR */}
        <div className="mb-8">
          <div className="relative">
            <input
              type="text"
              placeholder="Cari artikel berdasarkan judul, kategori, atau cabang..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full px-6 py-4 pr-12 border-2 rounded-xl text-lg focus:border-black focus:outline-none transition-all"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>
          {searchQuery && (
            <div className="mt-3 flex items-center gap-2">
              <p className="text-sm text-gray-600">
                Mencari: <span className="font-semibold">"{searchQuery}"</span>
              </p>
              <button
                onClick={() => handleSearchChange("")}
                className="text-sm text-blue-600 hover:underline font-medium"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* STATUS BAR */}
        <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
          <p className="text-lg font-semibold">
            Menampilkan {articles.length} dari {totalItems} artikel
            {searchQuery && ` | Pencarian: "${searchQuery}"`}
            {selectedCabang !== "Semua Cabang" &&
              ` | Cabang: ${selectedCabang}`}
            {selectedCategories.length > 0 &&
              ` | Kategori: ${selectedCategories.join(", ")}`}
          </p>
          {usingMock && (
            <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
              Data contoh
            </span>
          )}
        </div>

        {/* ERROR / INFO */}
        {error && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
            ⚠️ {error}
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-10">
            {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
              <div
                key={i}
                className="h-64 border rounded-2xl bg-white animate-pulse"
              />
            ))}
          </div>
        ) : (
          /* GRID ARTIKEL */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-10">
            {articles.length > 0 ? (
              articles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))
            ) : (
              <div className="col-span-3 text-center py-20">
                <p className="text-xl font-semibold text-gray-500 mb-2">
                  Tidak ada artikel yang sesuai dengan pencarian dan filter
                </p>
                <button
                  onClick={handleResetAllFilters}
                  className="mt-4 px-6 py-3 bg-black text-white font-semibold rounded-lg hover:bg-gray-800 transition-all"
                >
                  Reset Semua Filter
                </button>
              </div>
            )}
          </div>
        )}

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-4 py-2 border rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-all"
            >
              Prev
            </button>

            <div className="flex items-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-4 py-2 border rounded-lg text-sm transition-all ${
                      page === currentPage
                        ? "bg-black text-white font-bold border-black"
                        : "hover:bg-gray-100"
                    }`}
                  >
                    {page}
                  </button>
                )
              )}
            </div>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-4 py-2 border rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-all"
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* SECTION 3: WEATHER DASHBOARD - SEMUA CABANG */}
      <section className="mb-24">
        <div className="text-center mb-10">
          <h2 className="text-4xl font-bold mb-4">PRAKIRAAN CUACA</h2>
          <div className="w-24 h-1 mx-auto mb-4 bg-gray-300" />
          <p className="text-xl text-gray-600">
            Informasi cuaca terkini di seluruh cabang
          </p>
        </div>

        <WeatherDashboard />
      </section>

      <ScrollToTopButton />
    </main>
  );
}
