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

<<<<<<< HEAD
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
          <div className="space-y-6 max-w-4xl">
            {/* Ringkasan AI */}
            {(summaryJson?.one_liner || summaryJson?.summary) && (
              <div className="bg-white/10 p-5 rounded-lg border border-white/20">
                <h3 className="text-sm font-bold uppercase tracking-wider text-green-200 mb-2 flex items-center gap-2">
                  <span>⚡</span> Ringkasan AI
                </h3>
                <p className="text-lg font-medium text-white leading-relaxed">
                  "{summaryJson.one_liner || summaryJson.summary}"
                </p>
              </div>
            )}

            {/* Poin Penting */}
            {summaryJson?.key_points && Array.isArray(summaryJson.key_points) && summaryJson.key_points.length > 0 && (
              <div className="bg-white/5 p-5 rounded-lg border border-white/10">
                <h3 className="text-sm font-bold uppercase tracking-wider text-green-200 mb-4 flex items-center gap-2">
                  <span>📌</span> Poin Penting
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

            {/* Relevansi SPIL — supports both old (spil_relevance) and new (spil_score) format */}
            {(() => {
              const score = summaryJson?.spil_score ?? summaryJson?.spil_relevance?.score;
              const reasons = summaryJson?.spil_relevance?.reasons;
              if (score == null && !reasons) return null;
              const scorePercent = typeof score === 'number' ? Math.round(score * 100) : null;
              const scoreColor = scorePercent != null
                ? scorePercent >= 70 ? 'bg-green-400' : scorePercent >= 40 ? 'bg-yellow-400' : 'bg-red-400'
                : '';
              return (
                <div className="bg-white/5 p-5 rounded-lg border border-white/10">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-green-200 flex items-center gap-2">
                      <span>🎯</span> Relevansi SPIL
                    </h3>
                    {scorePercent != null && (
                      <div className="flex items-center gap-3">
                        <div className="w-24 h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${scoreColor} transition-all`} style={{ width: `${scorePercent}%` }} />
                        </div>
                        <span className="bg-white/20 px-3 py-1 rounded text-xs font-bold min-w-[60px] text-center">
                          {score}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Display spil_score_reason if available (new format) */}
                  {summaryJson?.spil_score_reason && (
                    <div className="mt-3 bg-white/10 p-3 rounded text-sm text-green-100 italic border border-green-500/20">
                      <span className="font-bold text-green-300 not-italic mr-1">💡 Alasan:</span> 
                      {summaryJson.spil_score_reason}
                    </div>
                  )}

                  {reasons && Array.isArray(reasons) && (
                    <ul className="space-y-2 mt-2">
                      {reasons.map((rs: string, i: number) => (
                        <li key={i} className="text-sm text-green-100 flex items-start">
                          <span className="text-green-400 mr-2 mt-1">●</span>
                          {rs}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })()}

            {/* Tags */}
            {summaryJson?.tags && Array.isArray(summaryJson.tags) && summaryJson.tags.length > 0 && (
              <div className="flex items-center gap-3 flex-wrap pt-2">
                <span className="text-green-300 font-bold uppercase tracking-wider text-xs">🏷️ Tags:</span>
                {summaryJson.tags.map((tag: string, i: number) => (
                  <span key={`tag-${i}`} className="bg-white/15 px-3 py-1.5 rounded-full text-green-50 text-xs font-semibold tracking-wide border border-white/10">
                    #{tag}
                  </span>
                ))}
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
=======
const AIBox = ({ summary, summary_json, summarizedAt }: { summary: string; summary_json?: any; summarizedAt?: string }) => {
  if (!summary && !summary_json) return null;

  return (
    <>
      <style>{`
        .ai-box::before { content: ''; position: absolute; top: -40px; right: -40px; width: 180px; height: 180px; border-radius: 50%; background: rgba(255,255,255,0.04); pointer-events: none; }
        .ai-box::after { content: ''; position: absolute; bottom: -60px; left: 40px; width: 260px; height: 260px; border-radius: 50%; background: rgba(255,255,255,0.03); pointer-events: none; }
      `}</style>
      <div
        className="ai-box text-white p-6 sm:p-10 mb-14 bg-gradient-to-br from-[#1a5020] via-[#2a7030] to-[#3A9542] relative z-0 overflow-hidden rounded-2xl shadow-xl"
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      >
        <div className="flex items-center gap-4 mb-8 relative z-10">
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

        {summary_json ? (
          <div className="space-y-5 sm:space-y-6 relative z-10">
            {summary_json.one_liner && (
              <p className="text-xl font-bold text-white leading-relaxed mb-6">
                "{summary_json.one_liner}"
              </p>
            )}

            {summary_json.key_points && summary_json.key_points.length > 0 && (
              <div className="bg-white/10 rounded-xl p-5 sm:p-6 border border-white/10">
                <h3 className="text-[#1a5020] bg-green-100 px-3 py-1 rounded text-xs font-bold uppercase inline-block mb-4">Poin Penting</h3>
                <ul className="space-y-3">
                  {summary_json.key_points.map((pt: string, idx: number) => (
                    <li key={idx} className="flex gap-3 text-green-50 leading-relaxed text-sm sm:text-base">
                      <span className="text-[#5cb85c] mt-1 text-xs">▶</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* SPIL Relevance & Evidence */}
            {summary_json.spil_relevance && (
              <div className="bg-[#1a1f1a]/30 rounded-xl p-5 sm:p-6 border border-[#3A9542]/50">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <h3 className="text-yellow-400 bg-yellow-400/10 px-3 py-1 rounded text-xs font-bold uppercase inline-block">Relevansi SPIL</h3>
                  <span className="text-xs sm:text-sm font-bold text-white bg-[#3A9542] px-2 py-0.5 rounded">Skor: {summary_json.spil_relevance.score}/100</span>
                  {summary_json.spil_relevance.band && (
                    <span className="text-xs sm:text-sm font-bold text-[#1a1f1a] bg-yellow-400 px-2 py-0.5 rounded uppercase">{summary_json.spil_relevance.band}</span>
                  )}
                </div>
                {summary_json.spil_relevance.evidence && (
                  <div className="flex gap-3 text-green-50 leading-relaxed text-xs sm:text-sm">
                    <span className="text-yellow-400 mt-0.5 text-sm">★</span>
                    <span>{summary_json.spil_relevance.evidence}</span>
                  </div>
                )}
              </div>
            )}

            {/* Opportunity Signals */}
            {summary_json.opportunity_signals && summary_json.opportunity_signals.length > 0 && (
              <div className="bg-[#1a1f1a]/30 rounded-xl p-5 sm:p-6 border border-blue-500/50">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <h3 className="text-blue-400 bg-blue-400/10 px-3 py-1 rounded text-xs font-bold uppercase inline-block">Peluang Bisnis</h3>
                </div>
                <ul className="space-y-3">
                  {summary_json.opportunity_signals.map((opp: any, idx: number) => (
                    <li key={idx} className="flex gap-3 text-green-50 leading-relaxed text-xs sm:text-sm">
                      <span className="text-blue-400 mt-0.5 text-sm">💡</span>
                      <div>
                        <p>{opp.desc}</p>
                        <div className="flex gap-2 mt-1.5 flex-wrap">
                          {opp.type && <span className="text-[10px] bg-blue-500/20 text-blue-200 px-2 py-0.5 rounded uppercase">{opp.type}</span>}
                          {opp.impact && <span className="text-[10px] bg-white/10 text-gray-300 px-2 py-0.5 rounded">Impact: {opp.impact}</span>}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Risk Signals */}
            {summary_json.risk_signals && summary_json.risk_signals.length > 0 && (
              <div className="bg-[#1a1f1a]/30 rounded-xl p-5 sm:p-6 border border-red-500/50">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <h3 className="text-red-400 bg-red-400/10 px-3 py-1 rounded text-xs font-bold uppercase inline-block">Waspada Risiko</h3>
                </div>
                <ul className="space-y-3">
                  {summary_json.risk_signals.map((risk: any, idx: number) => (
                    <li key={idx} className="flex gap-3 text-green-50 leading-relaxed text-xs sm:text-sm">
                      <span className="text-red-400 mt-0.5 text-sm">⚠️</span>
                      <div>
                        <p>{risk.desc}</p>
                        <div className="flex gap-2 mt-1.5 flex-wrap">
                          {risk.type && <span className="text-[10px] bg-red-500/20 text-red-200 px-2 py-0.5 rounded uppercase">{risk.type}</span>}
                          {risk.impact && <span className="text-[10px] bg-white/10 text-gray-300 px-2 py-0.5 rounded">Impact: {risk.impact}</span>}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Entities */}
            {summary_json.entities && (
              <div className="flex flex-wrap gap-2 pt-2">
                {summary_json.entities.companies?.map((c: string, i: number) => (
                  <span key={`company-${i}`} className="text-[10px] sm:text-xs font-semibold bg-white/20 text-white px-3 py-1.5 rounded-full border border-white/10">🏢 {c}</span>
                ))}
                {summary_json.entities.locations?.map((l: string, i: number) => (
                  <span key={`loc-${i}`} className="text-[10px] sm:text-xs font-semibold bg-white/20 text-white px-3 py-1.5 rounded-full border border-white/10">📍 {l}</span>
                ))}
                {summary_json.entities.ports?.map((p: string, i: number) => (
                  <span key={`port-${i}`} className="text-[10px] sm:text-xs font-semibold bg-white/20 text-white px-3 py-1.5 rounded-full border border-white/10">⚓ {p}</span>
                ))}
                {summary_json.entities.commodities?.map((c: string, i: number) => (
                  <span key={`com-${i}`} className="text-[10px] sm:text-xs font-semibold bg-white/20 text-white px-3 py-1.5 rounded-full border border-white/10">📦 {c}</span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-lg leading-relaxed mb-6 text-green-100 relative z-10 max-w-3xl">{summary}</p>
        )}

        <div className="flex justify-between text-xs sm:text-sm pt-5 mt-8 font-medium relative z-10 border-t border-white/15 text-white/55">
          <span>Model AI: {summary_json?.spil_relevance?.model || summary_json?.model || "gemini-pro"}</span>
          <span>Diringkas: {summarizedAt ? new Date(summarizedAt).toLocaleDateString("id-ID") : "-"}</span>
        </div>
      </div>
    </>
>>>>>>> origin/DesignFinal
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
