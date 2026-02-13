import { Link } from "react-router-dom";
import type { Article } from "../../types/Article";

interface Props {
  article: Article;
}

export function ArticleCard({ article }: Props) {
  return (
    <Link to={`/article/${article.slug}`} className="group h-full block">
      <div className="h-full p-6 border rounded-2xl hover:shadow-xl hover:-translate-y-2 transition-all bg-white flex flex-col relative">
        
        {/* JUDUL - Fixed 2 lines */}
        <h3 className="font-bold text-lg mb-3 line-clamp-2 min-h-[56px] group-hover:text-blue-600 transition-colors">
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
  );
}
