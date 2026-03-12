import { Link } from "react-router-dom";
import type { Article } from "../../types/Article";
import { getLastViewed, formatRelativeTime } from "@/utils/history";

interface Props {
  article: Article;
}

/** Extract first paragraph from content, truncated with "..." */
function getFirstParagraph(content?: string, maxLen = 150): string {
  if (!content) return "";
  const paragraphs = content.split(/\n\n|\r\n\r\n/).filter(p => p.trim().length > 20);
  const first = (paragraphs[0] || content).trim();
  if (first.length <= maxLen) return first;
  return first.slice(0, maxLen).replace(/\s+\S*$/, "") + "...";
}

export function ArticleCard({ article }: Props) {
  const lastViewed = getLastViewed(article.id);
  const viewStatus = lastViewed ? formatRelativeTime(lastViewed) : "Belum dilihat";
  const firstParagraph = getFirstParagraph(article.content);

  return (
    <Link to={`/article/${article.slug}`} className="group h-full block">
      <div className="h-full border border-gray-100 rounded-xl shadow-[10px_10px_0_rgba(58,149,66,0.12)] hover:-translate-y-2 transition-all duration-500 bg-white flex flex-col relative overflow-hidden">

        {/* THUMBNAIL IMAGE */}
        {article.image && (
          <div className="w-full h-48 sm:h-52 overflow-hidden bg-gray-50 flex-shrink-0 border-b border-gray-50">
            <img
              src={article.image}
              alt={article.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 bg-gray-100"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                if (target.parentElement) target.parentElement.style.display = 'none';
              }}
            />
          </div>
        )}

        <div className="flex-1 p-5 sm:p-6 flex flex-col z-10">
          {/* 1. TOP METADATA (Cabang & Status Kunjungan) */}
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-[#3A9542]" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
              <span
                className="text-[10px] font-black uppercase tracking-[1.5px] text-[#3A9542]"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {article.cabang}
              </span>
            </div>

            <div
              className={`flex items-center gap-1.5 text-[11px] font-bold ${lastViewed ? "text-[#3A9542]" : "text-gray-400"}`}
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              {lastViewed ? (
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
              {lastViewed ? `Dilihat ${viewStatus}` : "Belum dilihat"}
            </div>
          </div>

          {/* 2. JUDUL */}
          <h3 className="font-extrabold text-xl mb-3 line-clamp-2 min-h-[56px] 
                       transition-colors duration-300
                      leading-[1.3] tracking-[-0.02em] text-[#1a1f1a]"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            {article.title}
          </h3>

<<<<<<< HEAD
        {/* 3. MULTIPLE CATEGORIES & RELATED SOURCES BADGE */}
        <div className="mb-4 flex flex-wrap gap-2 min-h-[28px] items-center">
          {article.category.map((cat, index) => (
            <span
              key={`${article.id}-category-${index}`}
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              className="inline-flex items-center justify-center leading-none px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border bg-green-800 border-gray-200 rounded-md text-white hover:border-[#3A9542] hover:text-[#3A9542] hover:bg-[#3A9542]/5 transition-all cursor-pointer"
            >
              {cat}
            </span>
          ))}
          {article.related_sources?.sources && article.related_sources.sources.length > 0 && (
            <span
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              className="inline-flex items-center justify-center leading-none px-2.5 py-1 text-[10px] font-bold tracking-wider border bg-blue-50 border-blue-200 rounded-md text-blue-700 ml-auto"
              title={article.related_sources.sources.map(s => s.source_name).join(", ")}
            >
              +{article.related_sources.sources.length} Sumber Lainnya
            </span>
          )}
        </div>

        {/* 4. FIRST PARAGRAPH / SUMMARY */}
        <p className="text-sm mb-6 line-clamp-3 min-h-[60px] text-gray-500 leading-relaxed flex-grow" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          {firstParagraph || article.summary || "Ringkasan belum tersedia..."}
        </p>

        {/* 5. FOOTER */}
        <div className="flex items-center justify-between pt-5 border-t border-gray-50 mt-auto">
          <time className="text-[11px] font-bold text-gray-400 uppercase tracking-wider" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            {new Date(article.publishedAt).toLocaleDateString("id-ID", {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            })}
          </time>

          <div className="flex items-center gap-1 text-[#3A9542] text-xs font-bold opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Baca Selengkapnya
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
=======
          {/* 3. MULTIPLE CATEGORIES */}
          <div className="mb-4 flex flex-wrap gap-2 min-h-[28px]">
            {article.category.map((cat, index) => (
              <span
                key={`${article.id}-category-${index}`}
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                className="inline-flex items-center justify-center leading-none px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border bg-green-800 border-gray-200 rounded-md text-white hover:border-[#3A9542] hover:text-[#3A9542] hover:bg-[#3A9542]/5 transition-all cursor-pointer"
              >
                {cat}
              </span>
            ))}
>>>>>>> origin/DesignFinal
          </div>

          {/* 4. SUMMARY */}
          <p className="text-sm mb-6 line-clamp-3 min-h-[60px] text-gray-500 leading-relaxed flex-grow" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            {article.summary}
          </p>

          {/* 5. FOOTER */}
          <div className="flex items-center justify-between pt-5 border-t border-gray-50 mt-auto">
            <time className="text-[11px] font-bold text-gray-400 uppercase tracking-wider" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              })}
            </time>

            <div className="flex items-center gap-1 text-[#3A9542] text-xs font-bold opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Baca Selengkapnya
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </div>
          </div>

        </div>

        {/* Decorative Hover Ring */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#3A9542]/10 to-transparent rounded-full -mr-16 -mt-16 transition-transform duration-700 group-hover:scale-150 pointer-events-none" />
      </div>
    </Link>
  );
}
