import { Link } from "react-router-dom";
import type { Article } from "../../types/Article";

interface Props {
  article: Article;
}

export function ArticleCard({ article }: Props) {
  return (
    <Link to={`/article/${article.slug}`} className="group h-full block">
  <div className="h-full p-6 border border-gray-100 rounded-xl shadow-[10px_10px_0_rgba(58,149,66,0.12)] hover:-translate-y-2 transition-all duration-500 bg-white flex flex-col relative overflow-hidden">
    
    {/* 1. TOP METADATA (Cabang & Durasi) */}
    <div className="flex justify-between items-start mb-4">
      <span className="px-3 py-1 text-[10px] font-black uppercase tracking-[1.5px] rounded-lg border border-[#3A9542]/20 text-[#3A9542] bg-[#3A9542]/5">
        {article.cabang}
      </span>
      <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        5 min baca
      </div>
    </div>
    
    {/* 2. JUDUL - Menggunakan Plus Jakarta Sans */}
    <h3 className="font-extrabold text-xl mb-3 line-clamp-2 min-h-[56px] 
                  group-hover:text-[#3A9542] transition-colors duration-300
                  leading-[1.3] tracking-[-0.02em] text-[#1a1f1a]"
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {article.title}
    </h3>
    
    {/* 3. MULTIPLE CATEGORIES - Dibuat lebih subtle */}
    <div className="mb-4 flex flex-wrap gap-1.5 min-h-[26px]">
      {article.category.map((cat, index) => (
        <span 
          key={`${article.id}-category-${index}`}
          className="text-[11px] font-medium text-gray-400 hover:text-[#3A9542] transition-colors"
        >
          #{cat.replace(/\s+/g, '')}
        </span>
      ))}
    </div>
    
    {/* 4. SUMMARY - Line clamp agar rapi */}
    <p className="text-sm mb-6 line-clamp-3 min-h-[60px] text-gray-500 leading-relaxed flex-grow">
      {article.summary}
    </p>
    
    {/* 5. FOOTER - Tanggal & Action */}
    <div className="flex items-center justify-between pt-5 border-t border-gray-50 mt-auto">
      <time className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
        {new Date(article.publishedAt).toLocaleDateString("id-ID", {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })}
      </time>
      
      <div className="flex items-center gap-1 text-[#3A9542] text-xs font-bold opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300">
        Baca Selengkapnya
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
      </div>
    </div>

    {/* Dekorisasi Hover Ring (Opsional - Sangat subtle) */}
    <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#3A9542]/10 to-transparent rounded-full -mr-16 -mt-16 transition-transform duration-700 group-hover:scale-150" />
  </div>
</Link>
  );
}
