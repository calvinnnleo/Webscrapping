interface Props {
  number: number;
  title: string;
  cabang: string;
}

export function TopArticleCard({ number, title, cabang }: Props) {
  return (
    <div className="p-6 border rounded-lg hover:shadow-md transition-all group">
      <div className="w-12 h-12 border rounded-lg flex items-center justify-center mb-4">
        <span className="text-xl font-bold">{number}</span>
      </div>
      <h3 className="font-bold text-lg mb-2 line-clamp-2">{title}</h3>
      <p className="text-sm">{cabang}</p>
    </div>
  );
}
