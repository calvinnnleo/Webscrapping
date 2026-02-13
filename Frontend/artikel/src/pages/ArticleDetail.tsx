import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { WeatherWidget } from "@/components/WeatherWidget";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { fetchArticleById, fetchArticles } from "@/services/articleService";
import type { Article } from "@/types/Article";

// Fallback mock
import { mockArticles } from "@/constants/mockArticles";

export function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);

  const [article, setArticle] = useState<Article | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Scroll to top when slug changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  // Track scroll position
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Load article
  useEffect(() => {
    if (!slug) return;

    (async () => {
      setLoading(true);
      setNotFound(false);

      // Extract numeric id from slug (our slug format: "title-text-{id}")
      const idMatch = slug.match(/-(\d+)$/);
      const articleId = idMatch ? idMatch[1] : null;

      let found: Article | null = null;

      if (articleId) {
        // Try API first
        found = await fetchArticleById(articleId);
      }

      // Fall back to mock data if API didn't return anything
      if (!found) {
        const mock = mockArticles.find((a) => a.slug === slug);
        if (mock) found = mock;
      }

      if (!found) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setArticle(found);

      // Fetch related articles from the same branch
      try {
        const related = await fetchArticles({
          page: 1,
          pageSize: 4,
          branchId: found.cabang,
        });
        setRelatedArticles(
          related.articles.filter((a) => a.id !== found!.id).slice(0, 3)
        );
      } catch {
        // Fallback to mock related
        setRelatedArticles(
          mockArticles
            .filter(
              (a) => a.cabang === found!.cabang && a.slug !== found!.slug
            )
            .slice(0, 3)
        );
      }

      setLoading(false);
    })();
  }, [slug]);

  // Handler
  const handleBackToArticles = () => {
    navigate("/", { state: { scrollToSection: "articles" } });
  };

  // ----- LOADING STATE -----
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-10 w-32 bg-gray-200 rounded-lg" />
            <div className="h-8 w-full bg-gray-200 rounded-lg" />
            <div className="h-64 bg-gray-200 rounded-xl" />
            <div className="h-96 bg-gray-200 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  // ----- NOT FOUND STATE -----
  if (notFound || !article) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold mb-4">Artikel tidak ditemukan</h1>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-3 bg-black text-white font-semibold hover:bg-gray-800 transition-all"
        >
          ← Kembali
        </button>
      </div>
    );
  }

  /* Split content_text into readable paragraphs */
  const contentParagraphs = (article.content || article.summary || "")
    .split(/\n{2,}|\r\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  return (
    <div className="min-h-screen bg-white">
      {/* Sticky Navigation - Border muncul saat scroll */}
      <nav className={`sticky top-0 z-50 bg-white transition-all duration-300 ${
        isScrolled ? "border-b-2 border-black shadow-md" : ""
      }`}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-6">
          <button
            onClick={handleBackToArticles}
            className="flex items-center gap-2 px-6 py-2.5 bg-black text-white font-bold hover:bg-gray-800 transition-all duration-200 text-sm uppercase tracking-wider"
          >
            ← BACK
          </button>
          <div className="text-sm text-gray-600 flex items-center gap-2 font-medium">
            <a href="/" className="hover:text-black transition">Home</a>
            <span className="text-gray-400">/</span>
            <span className="text-black">Artikel</span>
          </div>
        </div>
      </nav>

      {/* Article Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        
        {/* Meta Bar */}
        <div className="flex flex-wrap items-center gap-4 pb-6 border-b-4 border-black mb-10">
          <div className="flex flex-wrap gap-3">
            {article.category.map((cat, index) => (
              <span 
                key={index}
                className="inline-block px-4 py-1.5 bg-black text-white text-xs font-bold uppercase tracking-widest"
              >
                {cat}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-6 text-gray-600 text-sm font-medium ml-auto">
            <span className="flex items-center gap-2">
              <span className="text-base">📅</span>
              {new Date(article.publishedAt).toLocaleDateString("id-ID")}
            </span>
          </div>
        </div>

        {/* Article Title */}
        <h1 className="text-5xl md:text-6xl font-black mb-6 leading-[1.1] tracking-tight text-black">
          {article.title}
        </h1>

        {/* Article Subtitle */}
        <p className="text-xl md:text-2xl text-gray-600 mb-12 leading-relaxed font-medium">
          {article.summary}
        </p>

        {/* Info Grid */}
        <div className="bg-gray-50 border-2 border-black p-8 md:p-10 mb-12 grid md:grid-cols-3 gap-8">
          <div className="border-l-4 border-black pl-6">
            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Cabang</p>
            <p className="text-xl font-bold text-black">{article.cabang}</p>
          </div>
          <div className="border-l-4 border-black pl-6">
            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Sumber</p>
            <p className="text-xl font-bold text-black">
              {article.source_id
                ? article.source_id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
                : `Prokal - ${article.cabang}`}
            </p>
          </div>
          <div className="border-l-4 border-black pl-6">
            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Tanggal Publish</p>
            <p className="text-xl font-bold text-black">
              {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        </div>

        {/* AI Summary Box */}
        <div className="bg-black text-white p-10 mb-12 border-l-8 border-gray-400 relative">
          <div className="flex items-center gap-4 mb-6">
            <span className="text-4xl">🤖</span>
            <h2 className="text-3xl font-black uppercase tracking-tight">Ringkasan AI</h2>
          </div>
          <p className="text-lg leading-relaxed mb-6 text-gray-200">
            {article.summary}
          </p>
          <div className="flex justify-between text-sm border-t border-gray-700 pt-6 text-gray-400 font-medium">
            <span>Model: gemini-pro</span>
            <span>
              Diringkas: {new Date().toLocaleDateString("id-ID")}
            </span>
          </div>
        </div>

        {/* Original Source Link */}
        {article.url && (
          <div className="mb-8">
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-blue-600 hover:bg-blue-50 transition-all text-sm font-medium"
            >
              🔗 Baca artikel asli
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        )}

        {/* Article Content */}
        <div className="bg-white border-2 border-black p-10 md:p-12 mb-16 prose prose-lg max-w-none">
          {contentParagraphs.length > 0 ? (
            contentParagraphs.map((paragraph, index) => (
              <p key={index} className="text-lg leading-relaxed text-gray-800 mb-8 font-normal">
                {paragraph}
              </p>
            ))
          ) : (
            <p className="text-gray-500 italic">
              Konten lengkap artikel tidak tersedia.
            </p>
          )}
        </div>

        {/* Related Section Header */}
        <div className="text-center mb-12 mt-20">
          <h2 className="text-4xl font-black mb-3 text-black uppercase tracking-tight">Informasi Terkait</h2>
          <div className="w-24 h-1 bg-black mx-auto mb-4"></div>
          <p className="text-xl text-gray-600 font-medium">
            Cuaca terkini dan artikel lainnya dari {article.cabang}
          </p>
        </div>

        {/* Weather Section */}
        <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white p-10 border-2 border-gray-700 mb-16 shadow-2xl">
          <h3 className="text-2xl font-black mb-8 flex items-center gap-4 uppercase tracking-tight">
            <span className="text-4xl">🌤️</span>
            <span>Prakiraan Cuaca - {article.cabang}</span>
          </h3>
          <WeatherWidget cityName={article.cabang} />
        </div>

        {/* Related Articles */}
        <div className="mb-16">
          <h3 className="text-3xl font-black mb-8 flex items-center gap-3 text-black uppercase tracking-tight">
            <span>📰 Artikel Terkait dari {article.cabang}</span>
          </h3>

          {relatedArticles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedArticles.map((relatedArticle) => (
                <ArticleCard
                  key={relatedArticle.id}
                  article={relatedArticle}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border-4 border-dashed border-gray-300 bg-gray-50">
              <p className="text-gray-600 text-xl font-bold uppercase tracking-wide">
                Belum ada artikel lain dari {article.cabang}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Back Button */}
        <div className="text-center mt-20 pt-12 border-t-4 border-black">
          <button
            onClick={handleBackToArticles}
            className="inline-flex items-center gap-4 px-10 py-4 bg-black text-white font-black hover:bg-gray-800 transition-all duration-200 shadow-lg text-lg uppercase tracking-widest"
          >
            ← BACK TO ARTICLES
          </button>
        </div>
      </div>

      {/* Scroll to Top Button */}
      <ScrollToTopButton />
    </div>
  );
}
