import type { Article } from "@/types/Article";

interface InfoItem {
  label: string;
  value: string;
}

const InfoBox = ({ items }: { items: InfoItem[] }) => (
  <div className="mb-14 rounded overflow-hidden bg-white border-2 border-[#d4e8d4]">
    <div className="grid md:grid-cols-3">
      {items.map((item, index) => (
        <div key={item.label} className={`p-6 ${index !== 0 ? "info-box-divider" : ""}`}>
          <p className="text-xs font-black uppercase tracking-widest mb-2 text-[#3A9542]">
            {item.label}
          </p>
          <p className="font-bold text-lg text-[#1a1f1a]">{item.value}</p>
        </div>
      ))}
    </div>
  </div>
);

const AIBox = ({ summary }: { summary: string }) => (
  <div className="ai-box text-white p-10 mb-14 bg-gradient-to-br from-[#1a5020] via-[#2a7030] to-[#3A9542] relative z-0 overflow-hidden">
    <div className="flex items-center gap-4 mb-5 relative z-10">
      <div className="w-12 h-12 flex items-center justify-center rounded-full text-2xl flex-shrink-0 bg-white/15">
        🤖
      </div>
      <div>
        <div className="tag-strip inline-block bg-[#3A9542] text-white px-3 py-0.5 text-xs font-bold tracking-widest uppercase mb-1">
          AI Generated
        </div>
        <h2 className="text-2xl font-black uppercase tracking-tight display-font">Ringkasan AI</h2>
      </div>
    </div>
    <p className="text-lg leading-relaxed mb-6 text-green-100 relative z-10 max-w-3xl">{summary}</p>
    <div className="flex justify-between text-sm pt-5 font-medium relative z-10 border-t border-white/15 text-white/55">
      <span>Model: gemini-pro</span>
      <span>Diringkas: {new Date().toLocaleDateString("id-ID")}</span>
    </div>
  </div>
);

const MetaBar = ({ article }: { article: Article }) => (
  <div className="flex flex-wrap items-center gap-4 mb-8">
    <div className="flex flex-wrap gap-2">
      {article.category.map((cat, index) => (
        <span key={index} className="category-badge bg-[#3A9542] text-white px-3.5 py-1 text-xs font-bold tracking-widest uppercase">
          {cat}
        </span>
      ))}
    </div>
    <div className="flex items-center gap-5 ml-auto text-sm font-medium text-[#6b7c6b]">
      <span className="flex items-center gap-1.5">
        <span className="text-[#3A9542]">📅</span>
        {new Date(article.publishedAt).toLocaleDateString("id-ID")}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="text-[#3A9542]">⏱️</span>
        8 mnt baca
      </span>
      <span className="flex items-center gap-1.5">
        <span className="text-[#3A9542]">👁️</span>
        2.4K views
      </span>
    </div>
  </div>
);

export { InfoBox, AIBox, MetaBar };
