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

            {/* SPIL Relevance & Evidence (supports old and new format) */}
            {(summary_json.spil_relevance || summary_json.spil_score != null) && (
              <div className="bg-[#1a1f1a]/30 rounded-xl p-5 sm:p-6 border border-[#3A9542]/50">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <h3 className="text-yellow-400 bg-yellow-400/10 px-3 py-1 rounded text-xs font-bold uppercase inline-block">Relevansi SPIL</h3>
                  {summary_json.spil_relevance && (
                    <span className="text-xs sm:text-sm font-bold text-white bg-[#3A9542] px-2 py-0.5 rounded">Skor: {summary_json.spil_relevance.score}/100</span>
                  )}
                  {summary_json.spil_score != null && (
                    <span className="text-xs sm:text-sm font-bold text-white bg-[#3A9542] px-2 py-0.5 rounded">Skor: {summary_json.spil_score}</span>
                  )}
                  {summary_json.spil_relevance?.band && (
                    <span className="text-xs sm:text-sm font-bold text-[#1a1f1a] bg-yellow-400 px-2 py-0.5 rounded uppercase">{summary_json.spil_relevance.band}</span>
                  )}
                </div>
                {(summary_json.spil_relevance?.evidence || summary_json.spil_score_reason) && (
                  <div className="flex gap-3 text-green-50 leading-relaxed text-xs sm:text-sm">
                    <span className="text-yellow-400 mt-0.5 text-sm">★</span>
                    <span>{summary_json.spil_score_reason || summary_json.spil_relevance?.evidence}</span>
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
