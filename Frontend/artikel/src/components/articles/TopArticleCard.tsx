import { Link } from "react-router-dom";
import type { Article } from "../../types/Article";

interface Props {
  article: Article;
  number: number;
<<<<<<< HEAD


=======
>>>>>>> origin/calvin
}

export function TopArticleCard({ article, number }: Props) {
  return (
    <Link to={`/article/${article.slug}`} className="group h-full block">
      <div className="h-full p-6 border rounded-2xl hover:shadow-xl hover:-translate-y-2 transition-all bg-white flex flex-col relative">

        {/* BADGE NOMOR - Top Left */}
        <div className="absolute top-4 left-4 bg-[#3A9542] w-12 h-12 rounded-lg flex items-center justify-center shadow-md">
          <span className="text-xl font-bold text-white">{number}</span>
        </div>
<<<<<<< HEAD
        
=======
>>>>>>> origin/calvin

        {/* JUDUL - Fixed 2 lines, with left padding for badge */}
        <h3 className="font-bold text-lg mb-3 line-clamp-2 min-h-[56px] group-hover:text-green-600 transition-colors pl-16">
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
<<<<<<< HEAD
          <span className="px-3 py-1 text-xs font-semibold rounded-full border inline-block bg-white shadow-md" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
=======
          <span className="px-3 py-1 text-xs font-semibold rounded-full border inline-block bg-white shadow-md">
>>>>>>> origin/calvin
            {article.cabang}
          </span>
        </div>

      </div>
    </Link>
  );
}
