import { Link } from "react-router-dom";
import type { Article } from "../../types/Article";

interface Props {
  article: Article;
}

export function ArticleCard({ article }: Props) {
  return (
    <Link to={`/article/${article.slug}`} className="group h-full">
      <div className="h-full p-6 border rounded-2xl hover:shadow-xl hover:-translate-y-2 transition-all bg-white flex flex-col">
        
        {/* CABANG - Fixed height */}
        <div className="mb-3">
          <span className="px-3 py-1 text-xs font-semibold rounded-full border inline-block">
            {article.cabang}
          </span>
        </div>
        
        {/* JUDUL - Fixed 2 lines */}
        <h3 className="font-bold text-lg mb-3 line-clamp-2 min-h-[56px] group-hover:text-blue-600 transition-colors">
          {article.title}
        </h3>
        
        {/* CATEGORY - Fixed height */}
        <div className="mb-3">
          <span className="px-3 py-1 text-xs font-semibold rounded-full border inline-block">
            {article.category}
          </span>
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
      </div>
    </Link>
  );
}
