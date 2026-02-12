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

  const [article, setArticle] = useState<Article | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Scroll to top when slug changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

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
          className="px-4 py-2 border rounded-lg hover:shadow-md transition-all"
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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={handleBackToArticles}
          className="flex items-center gap-2 mb-8 px-4 py-2 border rounded-lg hover:shadow-md transition-all font-medium"
        >
          ← Kembali
        </button>

        {/* Info Box */}
        <div className="bg-white border rounded-xl p-6 mb-8 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <p className="text-sm font-semibold uppercase mb-1">Cabang</p>
              <p className="font-semibold text-lg">{article.cabang}</p>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase mb-1">Sumber</p>
              <p className="font-semibold text-lg">
                {article.source_id
                  ? article.source_id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
                  : article.cabang}
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase mb-1">
                Tanggal Publish
              </p>
              <p className="font-semibold text-lg">
                {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <span className="px-4 py-2 border-2 text-sm font-bold rounded-lg uppercase">
              {article.category}
            </span>
            {article.tags &&
              article.tags
                .filter((t) => t !== article.category)
                .map((tag) => (
                  <span
                    key={tag}
                    className="px-4 py-2 border-2 text-sm font-bold rounded-lg uppercase"
                  >
                    {tag}
                  </span>
                ))}
            <span className="px-4 py-2 border-2 text-sm font-bold rounded-lg uppercase">
              {article.cabang}
            </span>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-bold mb-8 leading-tight">
          {article.title}
        </h1>

        {/* AI Summary */}
        <div className="bg-white border-2 rounded-xl p-6 mb-8 shadow-sm">
          <h2 className="text-xl font-bold mb-3">Ringkasan AI</h2>
          <p className="leading-relaxed text-lg mb-4">{article.summary}</p>
          <div className="flex justify-between text-sm border-t pt-3">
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
        <div className="bg-white border rounded-xl p-8 shadow-sm">
          <div className="prose prose-lg max-w-none">
            {contentParagraphs.length > 0 ? (
              contentParagraphs.map((paragraph, index) => (
                <p key={index} className="mb-4 leading-relaxed">
                  {paragraph}
                </p>
              ))
            ) : (
              <p className="text-gray-500 italic">
                Konten lengkap artikel tidak tersedia.
              </p>
            )}
          </div>
        </div>

        {/* RELATED INFO SECTION */}
        <div className="mt-16 mb-12">
          <div className="mb-8">
            <h2 className="text-3xl font-bold mb-2">Informasi Terkait</h2>
            <p className="text-lg text-gray-600">
              Cuaca terkini dan artikel lainnya dari {article.cabang}
            </p>
          </div>

          {/* Weather Widget */}
          <div className="mb-8">
            <h3 className="text-xl font-bold mb-4">
              🌤️ Prakiraan Cuaca - {article.cabang}
            </h3>
            <WeatherWidget cityName={article.cabang} />
          </div>

          {/* Related Articles */}
          <div>
            <h3 className="text-xl font-bold mb-4">
              📰 Artikel Terkait dari {article.cabang}
            </h3>

            {relatedArticles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedArticles.map((relatedArticle) => (
                  <ArticleCard
                    key={relatedArticle.id}
                    article={relatedArticle}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-10 border-2 border-dashed border-gray-300 rounded-lg bg-white">
                <p className="text-gray-500">
                  Belum ada artikel lain dari {article.cabang}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Back */}
        <div className="mt-12 text-center">
          <button
            onClick={handleBackToArticles}
            className="px-8 py-4 border-2 rounded-lg hover:shadow-lg transition-all font-semibold text-lg"
          >
            ← Kembali
          </button>
        </div>
      </div>

      <ScrollToTopButton />
    </div>
  );
}
