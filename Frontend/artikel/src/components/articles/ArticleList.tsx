import { mockArticles } from "@/constants/mockArticles";
import { ArticleCard } from "./ArticleCard";

export function ArticleList() {
  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {mockArticles.map((article) => (
        <ArticleCard key={article.id} article={article} />
      ))}
    </div>
  );
}
