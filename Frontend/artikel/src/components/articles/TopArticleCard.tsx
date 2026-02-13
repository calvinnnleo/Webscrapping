import { Link } from "react-router-dom";

interface Props {
  number: number;
  title: string;
  cabang: string;
  slug: string;
}

export function TopArticleCard({ number, title, cabang, slug }: Props) {
  return (
    <Link to={`/article/${slug}`} className="block">
      <div className="p-6 border rounded-lg hover:shadow-md transition-all group">
        <div className="w-12 h-12 border rounded-lg flex items-center justify-center mb-4">
          <span className="text-xl font-bold">{number}</span>
        </div>
        <h3 className="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">{title}</h3>
        <p className="text-sm">{cabang}</p>
      </div>
    </Link>
  );
}

