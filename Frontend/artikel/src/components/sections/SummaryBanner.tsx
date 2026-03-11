import type { AggregatedSummary } from "@/services/articleService";

interface SummaryBannerProps {
  summary: AggregatedSummary | null;
  isLoading: boolean;
  type: "global" | "branch";
  branchName?: string;
}

export function SummaryBanner({ summary, isLoading, type, branchName }: SummaryBannerProps) {
  if (isLoading) {
    return (
      <div className="w-full bg-[#f9faf7] py-6 border-b border-[#e8f5e9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse flex space-x-4">
            <div className="flex-1 space-y-4 py-1">
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!summary || !summary.summary_json) {
    return null;
  }

  const data = summary.summary_json;
  const title = type === "global" ? "Ringkasan Mingguan Global SPIL" : `Ringkasan Mingguan: Cabang ${branchName}`;
  
  return (
    <div className="w-full bg-gradient-to-r from-[#e8f5e9] to-[#f9faf7] py-8 border-b-2 border-[#3A9542]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-start gap-4">
          <div className="hidden sm:flex shrink-0 w-12 h-12 bg-[#3A9542] text-white rounded-full items-center justify-center text-2xl shadow-md">
            📊
          </div>
          <div className="flex-1">
            <h2 className="text-xl sm:text-2xl font-black text-[#1a4a1f] mb-2 uppercase tracking-wide flex items-center gap-2">
              <span className="sm:hidden">📊</span> {title}
            </h2>
            <div className="text-xs text-gray-500 mb-4 font-mono font-bold bg-white/50 inline-block px-3 py-1 rounded-md border border-gray-200">
              Periode: {data.period || "Tanggal tidak diketahui"} • Artikel: {summary.article_count}
              {type === "global" && summary.branch_count ? ` • Cabang disorot: ${summary.branch_count}` : ""}
            </div>
            
            <p className="text-gray-800 text-sm sm:text-base leading-relaxed font-medium mb-6 bg-white/60 p-4 rounded-xl shadow-sm border border-[#3A9542]/10 relative">
              <span className="absolute -top-3 -left-2 text-3xl opacity-20">❝</span>
              {data.executive_summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Opportunities / Peluang */}
              {((type === "global" ? data.cross_branch_opportunities : data.top_opportunities) || []).length > 0 && (
                <div className="bg-white rounded-xl p-5 shadow-sm border border-emerald-100">
                  <h3 className="text-[#3A9542] font-extrabold text-sm mb-3 flex items-center gap-2 uppercase tracking-wide">
                    <span className="text-lg">💡</span> Peluang Strategis
                  </h3>
                  <ul className="space-y-3">
                    {(type === "global" ? data.cross_branch_opportunities : data.top_opportunities).slice(0, 3).map((opp: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                        <span className="text-[#3A9542] mt-0.5 font-bold">↳</span>
                        <span className="leading-snug">{opp.desc || opp.action || opp.highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Risks / Highlight */}
              {((type === "global" ? data.strategic_risks : data.risk_alerts) || []).length > 0 ? (
                <div className="bg-white rounded-xl p-5 shadow-sm border border-rose-100">
                  <h3 className="text-rose-600 font-extrabold text-sm mb-3 flex items-center gap-2 uppercase tracking-wide">
                    <span className="text-lg">⚠️</span> Pantauan Risiko
                  </h3>
                  <ul className="space-y-3">
                    {(type === "global" ? data.strategic_risks : data.risk_alerts).slice(0, 3).map((risk: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                        <span className="text-rose-500 mt-0.5 font-bold">↳</span>
                        <span className="leading-snug">{risk.desc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (type === "global" && data.highlights && data.highlights.length > 0) ? (
                 <div className="bg-white rounded-xl p-5 shadow-sm border border-blue-100">
                  <h3 className="text-blue-600 font-extrabold text-sm mb-3 flex items-center gap-2 uppercase tracking-wide">
                    <span className="text-lg">📌</span> Sorotan Cabang
                  </h3>
                  <ul className="space-y-3">
                    {data.highlights.slice(0, 3).map((hl: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                        <span className="text-blue-500 mt-0.5 font-bold">↳</span>
                        <span className="leading-snug"><b>{hl.branch}:</b> {hl.highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
            
            {/* Tags / Trends */}
            <div className="mt-5 flex flex-wrap gap-2">
              {(data.tags || data.industry_trends || data.key_trends || []).slice(0, 5).map((t: string, idx: number) => (
                <span key={idx} className="px-2.5 py-1 bg-white border border-gray-200 text-gray-600 text-xs font-bold rounded-md shadow-sm">
                  #{t.replace(/^#/, '')}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
