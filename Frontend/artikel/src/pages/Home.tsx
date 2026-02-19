import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { cabangList } from "@/constants/branches";
import { categories } from "@/constants/categories";
import { TopArticleCard } from "@/components/articles/TopArticleCard";
import { ArticleResults } from "@/components/articles/ArticleResults";
import { WeatherWidget } from "@/components/WeatherWidget";
import { WeatherDashboard } from "@/components/weatherDashboard";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { fetchArticles, type PaginatedArticles } from "@/services/articleService";
import type { Article } from "@/types/Article";
import { mockArticles } from "@/constants/mockArticles";

const ITEMS_PER_PAGE = 6;

export function Home() {
  const location = useLocation();
  const articlesRef = useRef<HTMLElement>(null);

  // ── Filters ────────────────────────────────────────────────────────────────
  const [selectedCabang, setSelectedCabang] = useState("Semua Cabang");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // ── Data ───────────────────────────────────────────────────────────────────
  const [articles, setArticles] = useState<Article[]>([]);
  const [topArticles, setTopArticles] = useState<Article[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMock, setUsingMock] = useState(false);

  // ── Scroll to articles when navigating back from detail page ───────────────
  useEffect(() => {
    if (location.state?.scrollToSection === "articles" && articlesRef.current) {
      setTimeout(() => {
        articlesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [location]);

  // ── Fetch top 5 articles on mount ─────────────────────────────────────────
  useEffect(() => {
    fetchArticles({ page: 1, pageSize: 5 })
      .then((r) => setTopArticles(r.articles))
      .catch(() => setTopArticles(mockArticles.slice(0, 5)));
  }, []);

  // ── Main data fetch ────────────────────────────────────────────────────────
  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const tag = selectedCategories.length === 1 ? selectedCategories[0] : undefined;

      const result: PaginatedArticles = await fetchArticles({
        page: currentPage,
        pageSize: ITEMS_PER_PAGE,
        branchId: selectedCabang !== "Semua Cabang" ? selectedCabang : undefined,
        tag,
        search: searchQuery || undefined,
      });

      // Client-side multi-category filter (API only supports single tag at a time)
      let filtered = result.articles;
      if (selectedCategories.length > 1) {
        filtered = filtered.filter(
          (a) =>
            a.category.some((c) => selectedCategories.includes(c)) ||
            (a.tags && a.tags.some((t) => selectedCategories.includes(t)))
        );
      }

      setArticles(filtered);
      setTotalItems(result.total);
      setTotalPages(result.totalPages);
      setUsingMock(false);
    } catch (err) {
      console.warn("API unavailable, falling back to mock data", err);

      // Client-side filtering on mock data
      const filtered = mockArticles.filter((a) => {
        const matchCabang =
          selectedCabang === "Semua Cabang" || a.cabang === selectedCabang;
        const matchCategory =
          selectedCategories.length === 0 ||
          a.category.some((cat) => selectedCategories.includes(cat));
        const q = searchQuery.toLowerCase();
        const matchSearch =
          !searchQuery ||
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.category.some((cat) => cat.toLowerCase().includes(q)) ||
          a.cabang.toLowerCase().includes(q);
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

  // ── Handlers ───────────────────────────────────────────────────────────────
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

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <main className="max-w-7xl mx-auto px-4 py-20">
      {/* ── SECTION 1: TOP 5 ──────────────────────────────────────────────── */}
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

      {/* ── SECTION 2: ARTIKEL TERBARU ────────────────────────────────────── */}
      <section ref={articlesRef} id="articles" className="mb-24">
        <div className="text-center mb-10">
          <h2 className="text-4xl font-bold mb-4">ARTIKEL TERBARU</h2>
          <div className="w-24 h-1 mx-auto mb-4 bg-gray-300" />
          <p className="text-xl text-gray-600">
            Filter dan cari artikel berdasarkan preferensi Anda
          </p>
        </div>

        {/* Weather widget – shown only when a specific branch is selected */}
        {selectedCabang !== "Semua Cabang" && (
          <div className="mb-8">
            <WeatherWidget cityName={selectedCabang} />
          </div>
        )}

        {/* Filter: Branch */}
        <div className="mb-6">
          <label className="block text-sm font-semibold mb-3 uppercase tracking-wide">
            Filter Cabang
          </label>
          <div className="flex flex-wrap gap-3">
            <FilterButton
              label="Semua Cabang"
              active={selectedCabang === "Semua Cabang"}
              onClick={() => handleCabangChange("Semua Cabang")}
            />
            {cabangList.map((cabang) => (
              <FilterButton
                key={cabang}
                label={cabang}
                active={selectedCabang === cabang}
                onClick={() => handleCabangChange(cabang)}
              />
            ))}
          </div>
        </div>

        {/* Filter: Category */}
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
              <FilterButton
                key={category}
                label={category}
                active={selectedCategories.includes(category)}
                onClick={() => handleCategoryToggle(category)}
              />
            ))}
          </div>
        </div>

        {/* Search bar */}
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

        {/* API error / mock data notice */}
        {error && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
            ⚠️ {error}
          </div>
        )}

        {/* Article grid + pagination via ArticleResults */}
        <ArticleResults
          paginatedArticles={articles}
          totalItems={totalItems}
          searchQuery={searchQuery}
          selectedCabang={selectedCabang}
          selectedCategories={selectedCategories}
          currentPage={currentPage}
          totalPages={totalPages}
          loading={loading}
          usingMock={usingMock}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={handlePageChange}
          onResetFilter={handleResetAllFilters}
        />
      </section>

      {/* ── SECTION 3: WEATHER DASHBOARD ─────────────────────────────────── */}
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

// ── Small reusable filter button ──────────────────────────────────────────────
function FilterButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-5 py-2.5 border-2 rounded-lg font-semibold transition-all ${active
          ? "bg-black text-white border-black"
          : "border-gray-300 hover:border-black"
        }`}
    >
      {label}
    </button>
  );
}
