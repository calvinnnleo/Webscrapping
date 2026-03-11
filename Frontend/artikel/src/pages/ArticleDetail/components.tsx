import type { Article } from "@/types/Article";

interface InfoItem {
  label: string;
  value: string;
  url?: string;
}

const InfoBox = ({ items }: { items: InfoItem[] }) => (
  <div className="mb-14 rounded overflow-hidden bg-white border-2 border-[#d4e8d4]">
    <div className="grid md:grid-cols-3">
      {items.map((item, index) => (
        <div key={item.label} className={`p-6 ${index !== 0 ? "info-box-divider" : ""}`}>
          <p className="text-xs font-black uppercase tracking-widest mb-2 text-[#3A9542]">
            {item.label}
          </p>
          <div className="font-bold text-lg text-[#1a1f1a] truncate">
            {item.url ? (
              <a 
                href={item.url} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="hover:text-[#3A9542] hover:underline transition-colors flex items-center gap-1 inline-flex"
                title="Buka artikel asli"
              >
                <span className="truncate max-w-[200px] md:max-w-[250px] inline-block">{item.value}</span>
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
              </a>
            ) : (
              item.value
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const AIBox = ({ summary, summaryJson, summaryStatus }: { summary: string, summaryJson?: Record<string, any>, summaryStatus: string }) => {
  const isStructured = Boolean(summaryJson && typeof summaryJson === 'object' && Object.keys(summaryJson).length > 0);

  if (summaryStatus !== 'done') {
    return (
      <div className="ai-box text-white p-10 mb-14 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600 relative z-0 overflow-hidden rounded-xl shadow-lg">
        <div className="flex items-center gap-4 mb-2 relative z-10">
          <div className="w-12 h-12 flex items-center justify-center rounded-full text-2xl flex-shrink-0 bg-white/20">
            ⏳
          </div>
          <div>
            <div className="tag-strip inline-block bg-white text-orange-600 px-3 py-0.5 text-xs font-bold tracking-widest uppercase mb-1">
              Processing
            </div>
            <h2 className="text-2xl font-black uppercase tracking-tight display-font">Belum Terangkum</h2>
          </div>
        </div>
        <p className="text-lg leading-relaxed mt-4 text-orange-50 relative z-10 max-w-3xl">
          Artikel ini sedang menunggu giliran untuk dianalisis oleh AI. Ringkasan akan segera muncul.
        </p>
      </div>
    );
  }

  return (
    <div className="ai-box text-white p-10 mb-14 bg-gradient-to-br from-[#1a5020] via-[#2a7030] to-[#3A9542] relative z-0 overflow-hidden rounded-xl shadow-lg">
      <div className="flex items-center gap-4 mb-8 relative z-10">
        <div className="w-12 h-12 flex items-center justify-center rounded-full text-2xl flex-shrink-0 bg-white/15">
          🤖
        </div>
        <div>
          <div className="tag-strip inline-block bg-[#3A9542] text-white px-3 py-0.5 text-xs font-bold tracking-widest uppercase mb-1">
            AI Generated
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight display-font">Analisis AI</h2>
        </div>
      </div>

      <div className="relative z-10">
        {!isStructured ? (
          <p className="text-lg leading-relaxed mb-8 text-green-100 max-w-3xl">{summary}</p>
        ) : (
          <div className="space-y-8 max-w-4xl">
            {/* Kesimpulan Cepat / Summary */}
            {(summaryJson?.one_liner || summaryJson?.summary) && (
              <div className="bg-white/10 p-5 rounded-lg border border-white/20">
                <h3 className="text-sm font-bold uppercase tracking-wider text-green-200 mb-2 flex items-center gap-2">
                  <span>⚡</span> Kesimpulan Cepat
                </h3>
                <p className="text-xl font-medium text-white leading-relaxed">
                  {summaryJson.one_liner || summaryJson.summary}
                </p>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-8">
              {/* Poin Utama */}
              {summaryJson?.key_points && Array.isArray(summaryJson.key_points) && summaryJson.key_points.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-green-200 mb-4 flex items-center gap-2">
                    <span>📌</span> Poin Utama
                  </h3>
                  <ul className="space-y-3">
                    {summaryJson.key_points.map((pt: string, i: number) => (
                      <li key={i} className="flex items-start text-green-50">
                        <span className="text-green-300 mr-3 mt-1 text-xs">▶</span>
                        <span className="leading-relaxed">{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Relevansi SPIL / Opportunity Signals */}
              <div className="space-y-6">
                {summaryJson?.spil_relevance && (
                  <div className="bg-white/5 p-5 rounded-lg border border-white/10">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-green-200 flex items-center gap-2">
                        <span>🎯</span> Relevansi SPIL
                      </h3>
                      {typeof summaryJson.spil_relevance.score === 'number' && (
                        <div className="bg-white/20 px-3 py-1 rounded text-xs font-bold">
                          Skor: {summaryJson.spil_relevance.score}
                        </div>
                      )}
                    </div>
                    {summaryJson.spil_relevance.reasons && Array.isArray(summaryJson.spil_relevance.reasons) && (
                       <ul className="space-y-2 mt-2">
                        {summaryJson.spil_relevance.reasons.map((rs: string, i: number) => (
                           <li key={i} className="text-sm text-green-100 flex items-start">
                             <span className="text-green-400 mr-2 mt-1">●</span>
                             {rs}
                           </li>
                        ))}
                       </ul>
                    )}
                  </div>
                )}

                {summaryJson?.opportunity_signals && Array.isArray(summaryJson.opportunity_signals) && summaryJson.opportunity_signals.length > 0 && (
                   <div className="bg-[#f0f9ff]/10 p-5 rounded-lg border border-blue-200/20">
                     <h3 className="text-sm font-bold uppercase tracking-wider text-blue-200 mb-3 flex items-center gap-2">
                        <span>💡</span> Peluang Bisnis
                     </h3>
                     <ul className="space-y-3">
                        {summaryJson.opportunity_signals.map((opp: any, i: number) => (
                           <li key={i} className="text-sm text-blue-50">
                             <div className="font-bold text-blue-200 mb-1">{opp.type || 'Peluang'}</div>
                             <div className="leading-relaxed opacity-90">{opp.desc || typeof opp === 'string' ? opp : JSON.stringify(opp)}</div>
                           </li>
                        ))}
                     </ul>
                   </div>
                )}
              </div>
            </div>

            {/* Tags display (new optimized format) */}
            {summaryJson?.tags && Array.isArray(summaryJson.tags) && summaryJson.tags.length > 0 && (
              <div className="pt-4 border-t border-white/10 flex items-center gap-4 flex-wrap text-xs">
                 <span className="text-green-300 font-bold uppercase tracking-wider">Tags:</span>
                 {summaryJson.tags.map((tag: string, i: number) => (
                   <span key={`tag-${i}`} className="bg-white/10 px-2 py-1 rounded text-green-50 uppercase tracking-widest">#{tag}</span>
                 ))}
              </div>
            )}

            {/* Relevansi SPIL Score (new optimized format fallback) */}
            {!summaryJson?.spil_relevance && typeof summaryJson?.spil_score === 'number' && (
              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-sm w-full">
                <span className="text-green-300 font-bold uppercase tracking-wider flex items-center gap-2"><span>🎯</span> Relevansi SPIL:</span>
                <span className="bg-white/20 px-3 py-1 rounded text-xs font-bold">{summaryJson.spil_score}</span>
              </div>
            )}
            
            {/* Entities display (old format) */}
            {summaryJson?.entities && (
              <div className="pt-4 border-t border-white/10 hidden md:flex items-center gap-4 flex-wrap text-xs">
                 <span className="text-green-300 font-bold uppercase tracking-wider">Entitas:</span>
                 {summaryJson.entities.locations && Array.isArray(summaryJson.entities.locations) && summaryJson.entities.locations.slice(0, 3).map((loc: string, i: number) => (
                   <span key={`loc-${i}`} className="bg-white/10 px-2 py-1 rounded text-green-50">📍 {loc}</span>
                 ))}
                 {summaryJson.entities.companies && Array.isArray(summaryJson.entities.companies) && summaryJson.entities.companies.slice(0, 3).map((comp: string, i: number) => (
                   <span key={`comp-${i}`} className="bg-white/10 px-2 py-1 rounded text-green-50">🏢 {comp}</span>
                 ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-between text-xs pt-6 mt-6 font-medium relative z-10 border-t border-white/15 text-white/55">
        <span>Model: {summaryJson?.model || 'gemini-pro'}</span>
        <span>Dianalisis pada: {new Date().toLocaleDateString("id-ID", { year: 'numeric', month: 'long', day: 'numeric'})}</span>
      </div>
    </div>
  );
};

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
    </div>
  </div>
);

export { InfoBox, AIBox, MetaBar };
