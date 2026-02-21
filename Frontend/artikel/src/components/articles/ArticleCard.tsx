import { Link } from "react-router-dom";
import type { Article } from "../../types/Article";

interface Props {
  article: Article;
}

export function ArticleCard({ article }: Props) {
  return (
    <Link to={`/article/${article.slug}`} className="group h-full block">
<<<<<<< HEAD
  <div className="h-full p-6 border border-gray-100 rounded-xl shadow-[10px_10px_0_rgba(58,149,66,0.12)] hover:-translate-y-2 transition-all duration-500 bg-white flex flex-col relative overflow-hidden">
    
    {/* 1. TOP METADATA (Cabang & Durasi) */}
   <div className="flex justify-between items-center mb-4">
  
  {/* Grup Kiri: Ikon Lokasi & Nama Cabang */}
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

  {/* Grup Kanan: Ikon Jam & Waktu Baca */}
  <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif"  }}>
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
    5 min baca
  </div>

</div>
    
    {/* 2. JUDUL - Menggunakan Plus Jakarta Sans */}
    <h3 className="font-extrabold text-xl mb-3 line-clamp-2 min-h-[56px] 
                   transition-colors duration-300
                  leading-[1.3] tracking-[-0.02em] text-[#1a1f1a]"
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {article.title}
    </h3>
    
   {/* 3. MULTIPLE CATEGORIES - Bergaya Badge dengan Border */}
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
</div>
    
    {/* 4. SUMMARY - Line clamp agar rapi */}
    <p className="text-sm mb-6 line-clamp-3 min-h-[60px] text-gray-500 leading-relaxed flex-grow" style={{ fontFamily:"'Plus Jakarta Sans', sans-serif"   }}>
      {article.summary}
    </p>
    
    {/* 5. FOOTER - Tanggal & Action */}
    <div className="flex items-center justify-between pt-5 border-t border-gray-50 mt-auto">
      <time className="text-[11px] font-bold text-gray-400 uppercase tracking-wider" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif"  }}>
        {new Date(article.publishedAt).toLocaleDateString("id-ID", {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })}
      </time>
      
      <div className="flex items-center gap-1 text-[#3A9542] text-xs font-bold opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif"  }}>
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
=======
      <div className="h-full p-6 border rounded-2xl hover:shadow-xl hover:-translate-y-2 transition-all bg-white flex flex-col relative">
        
        {/* JUDUL - Fixed 2 lines */}
        <h3 className="font-bold text-lg mb-3 line-clamp-2 min-h-[56px] group-hover:text-green-600 transition-colors">
          {article.title}
        </h3>
        
        {/* MULTIPLE CATEGORIES - Fixed height with flex wrap */}
        <div className="mb-3 flex flex-wrap gap-2 min-h-[28px]">
          {article.category.map((cat, index) => (
            <span 
              key={`${article.id}-category-${index}`}
              className="px-3 py-1 text-xs font-semibold rounded-full border inline-block hover:bg-gray-50 transition-colors"
            >
              {cat}
            </span>
          ))}
        </div>
        
        {/* SUMMARY - Fixed 2 lines, grows to push footer down */}
        <p className="text-sm mb-4 line-clamp-2 min-h-[40px] text-gray-600 flex-grow">
          {article.summary}
        </p>
        
        {/* TANGGAL - Always at bottom */}
        <div className="flex items-center text-xs gap-2 text-gray-500 pt-3 border-t mt-auto">
          <time>{new Date(article.publishedAt).toLocaleDateString("id-ID")}</time>
          <span>•</span>
          <span>5 min baca</span>
        </div>

        {/* BADGE CABANG - Bottom Right (Inside Card) */}
        <div className="absolute bottom-4 right-4">
          <span className="px-3 py-1 text-xs font-semibold rounded-full border inline-block bg-white shadow-md">
            {article.cabang}
          </span>
        </div>
      </div>
    </Link>
>>>>>>> origin/calvin
  );
}
