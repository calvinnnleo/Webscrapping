/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { StatCard } from "@/components/analytics/StatCard";
import { ActivityLogTable } from "@/components/analytics/ActivityLogTable";
import { FullActivityLog } from "@/components/analytics/FullActivityLog";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import type { ActivityLog } from "@/types/analytics";

import {
  fetchDashboardStats,
  fetchActivityLogs,
  fetchRunStats,
  fetchLLMQuota,
  triggerSummary,
  triggerScrape,
  type DashboardStats,
  type BackendRunStats,
  type LLMQuota,
} from "@/services/analyticsService";

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export function Analytics() {
  // Real data states — all connected to backend
  const [dashStats, setDashStats] = useState<DashboardStats | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [runStats, setRunStats] = useState<BackendRunStats[]>([]);
  const [llmQuota, setLlmQuota] = useState<LLMQuota | null>(null);
  const [loading, setLoading] = useState(true);

  // Trigger states
  const [isScraping, setIsScraping] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [triggerMessage, setTriggerMessage] = useState<string | null>(null);

  // Load data from backend
  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const [stats, logs, runs, quota] = await Promise.all([
        fetchDashboardStats(),
        fetchActivityLogs(200),
        fetchRunStats(100),
        fetchLLMQuota().catch(() => null),
      ]);

      setDashStats(stats);
      setActivityLogs(logs);
      setRunStats(runs);
      setLlmQuota(quota);
    } catch (err) {
      console.error("Analytics API error:", err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    // Auto polling every 10 seconds for "real-time" feel
    const interval = setInterval(() => {
      loadData(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [loadData]);

  const handleTriggerScrape = async () => {
    setIsScraping(true);
    setTriggerMessage(null);
    try {
      const result = await triggerScrape();
      setTriggerMessage(`✅ Scraping dimulai! Run ID: ${result.run_id || 'started'}`);
      setTimeout(() => loadData(true), 3000);
    } catch (err) {
      setTriggerMessage(`❌ Gagal memulai scraping: ${err}`);
    } finally {
      setIsScraping(false);
      setTimeout(() => setTriggerMessage(null), 8000);
    }
  };

  const handleTriggerSummary = async () => {
    setIsSummarizing(true);
    setTriggerMessage(null);
    try {
      const result = await triggerSummary("all", "gemini", 200);
      setTriggerMessage(`✅ Summary AI dimulai! Run ID: ${result.run_id || 'started'}`);
      setTimeout(() => loadData(true), 3000);
    } catch (err) {
      setTriggerMessage(`❌ Gagal memulai summary: ${err}`);
    } finally {
      setIsSummarizing(false);
      setTimeout(() => setTriggerMessage(null), 8000);
    }
  };

  // Detect live activity (LLM Batch Processing)
  const liveBatchLog = activityLogs.find(
    (log) =>
      (log.action.includes("[llm_batch]") || log.action.includes("[summary_trigger]")) &&
      new Date().getTime() - new Date(log.timestamp).getTime() < 5 * 60 * 1000, // Last 5 mins
  );

  // Recent logs for the small table
  const recentLogs = activityLogs.slice(0, 5);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold mb-2">Analytics Dashboard</h1>
              <p className="text-lg text-gray-600">
                Monitoring scraping, LLM summarization, dan aktivitas sistem
              </p>
            </div>
            <div className="flex items-center gap-3">
              {loading && (
                <div className="flex items-center gap-2 text-blue-600 text-sm font-medium animate-pulse">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  Updating...
                </div>
              )}
              <button
                onClick={() => loadData()}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-all"
              >
                Refresh
              </button>
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 bg-purple-50 text-purple-700 rounded-lg text-sm border border-purple-200 font-medium flex items-center gap-2">
              <span className="text-lg">🤖</span> Scraping & Summarize otomatis setiap hari jam 08:00 WIB
            </div>
            <button
              onClick={handleTriggerScrape}
              disabled={isScraping}
              className="px-4 py-2.5 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700 disabled:opacity-50 transition-all flex items-center gap-2 shadow-sm"
            >
              {isScraping ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              )}
              {isScraping ? "Scraping..." : "Mulai Scraping Sekarang"}
            </button>
            <button
              onClick={handleTriggerSummary}
              disabled={isSummarizing}
              className="px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center gap-2 shadow-sm"
            >
              {isSummarizing ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              )}
              {isSummarizing ? "Summarizing..." : "Mulai Summary AI"}
            </button>
          </div>

          {/* Trigger Feedback */}
          {triggerMessage && (
            <div className={`mt-3 px-4 py-2.5 rounded-lg text-sm font-medium border ${
              triggerMessage.startsWith('✅')
                ? 'bg-green-50 text-green-700 border-green-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}>
              {triggerMessage}
            </div>
          )}
        </div>

        {/* ============ LIVE ACTIVITY BANNER ============ */}
        {liveBatchLog && (
          <div className="mb-8 bg-blue-600 text-white p-4 rounded-xl shadow-lg animate-pulse flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-white p-2 rounded-lg">
                <svg
                  className="w-6 h-6 text-blue-600 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              </div>
              <div>
                <p className="font-bold text-lg">
                  Aktivitas LLM Sedang Berjalan
                </p>
                <p className="text-blue-100 italic text-sm">
                  {liveBatchLog.action.replace("[llm_batch] ", "").replace("[summary_trigger] ", "")}
                </p>
              </div>
            </div>
            <div className="hidden md:block text-right">
              <span className="px-3 py-1 bg-blue-500 rounded-full text-xs font-bold uppercase tracking-wider">
                Live Status
              </span>
            </div>
          </div>
        )}

  <div className="mb-10">
    <h3 className="text-xl font-semibold mb-4 text-gray-800 flex items-center gap-2">
      <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
      Overview Pipeline
    </h3>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Artikel"
            value={dashStats?.totalArticles.toLocaleString() || "—"}
            subtitle="Di database"
            icon={
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                />
              </svg>
            }
          />

          <StatCard
            title="Total Scrape Runs"
            value={dashStats?.totalRuns.toLocaleString() || "—"}
            subtitle={`${dashStats?.completedRuns || 0} berhasil, ${dashStats?.failedRuns || 0} gagal`}
            icon={
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            }
            trend={
              dashStats?.successRate
                ? {
                    value: dashStats.successRate,
                    isPositive: dashStats.successRate > 50,
                  }
                : undefined
            }
          />

          <StatCard
            title="Summary Done"
            value={dashStats?.summaryDone.toLocaleString() || "—"}
            subtitle={`${dashStats?.summaryPending || 0} pending`}
            icon={
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            }
          />

          <StatCard
            title="Total Errors"
            value={dashStats?.totalErrors.toLocaleString() || "0"}
            subtitle="Scrape errors"
            icon={
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            }
          />
    </div>
  </div>


        {/* ============ ARTICLES BY BRANCH (Pie) + SUMMARY STATUS + LLM QUOTA ============ */}
        {/* Source: /branches + /api/summaries/stats + /api/llm/quota */}
        {dashStats && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Articles by Branch */}
            <div className="bg-white border rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold mb-4">Artikel per Cabang</h3>
              {dashStats.articlesByBranch.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={dashStats.articlesByBranch}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="count"
                      nameKey="branch"
                      label={(props: any) => `${props.branch}: ${props.count}`}
                    >
                      {dashStats.articlesByBranch.map(
                        (_entry: any, index: number) => (
                          <Cell
                            key={index}
                            fill={PIE_COLORS[index % PIE_COLORS.length]}
                          />
                        ),
                      )}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-500 text-center py-12">
                  Belum ada data
                </p>
              )}
            </div>

            {/* Summary Status Breakdown */}
            <div className="bg-white border rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold mb-4">Status LLM Summary</h3>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Selesai</span>
                    <span className="font-bold text-green-600">
                      {dashStats.summaryDone}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-green-500 h-4 rounded-full transition-all"
                      style={{
                        width: `${dashStats.totalArticles > 0 ? (dashStats.summaryDone / dashStats.totalArticles) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-gray-900">Processing</span>
                    <span className="font-bold text-gray-900">
                      {dashStats.summaryProcessing}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-blue-500 h-4 rounded-full transition-all"
                      style={{
                        width: `${dashStats.totalArticles > 0 ? (dashStats.summaryProcessing / dashStats.totalArticles) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Pending</span>
                    <span className="font-bold text-yellow-600">
                      {dashStats.summaryPending}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-yellow-500 h-4 rounded-full transition-all"
                      style={{
                        width: `${dashStats.totalArticles > 0 ? (dashStats.summaryPending / dashStats.totalArticles) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Gagal / Skip</span>
                    <span className="font-bold text-red-600">
                      {dashStats.summaryFailed}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-red-500 h-4 rounded-full transition-all"
                      style={{
                        width: `${dashStats.totalArticles > 0 ? (dashStats.summaryFailed / dashStats.totalArticles) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t text-sm text-gray-600 space-y-1">
                  <p>
                    Total artikel di DB:{" "}
                    <span className="font-bold">
                      {dashStats.totalArticles.toLocaleString()}
                    </span>
                  </p>
                  <p>
                    Provider LLM:{" "}
                    <span className="font-bold">Gemini / Groq</span>
                  </p>
                </div>
              </div>
            </div>

            {/* LLM Quota */}
            <div className="bg-white border rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold mb-4"> LLM Token Quota</h3>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Terpakai</span>
                    <span className="font-bold text-blue-600">
                      {llmQuota?.used.toLocaleString() || 0} /{" "}
                      {llmQuota?.limit.toLocaleString() || "—"}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className={`h-4 rounded-full transition-all ${
                        !llmQuota
                          ? "bg-gray-400"
                          : llmQuota.used / llmQuota.limit > 0.9
                            ? "bg-red-500"
                            : llmQuota.used / llmQuota.limit > 0.7
                              ? "bg-yellow-500"
                              : "bg-blue-500"
                      }`}
                      style={{
                        width: `${llmQuota ? Math.min((llmQuota.used / llmQuota.limit) * 100, 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t text-sm text-gray-600 space-y-1">
                  <p>
                    Sisa Kuota:{" "}
                    <span className="font-bold text-green-600">
                      {llmQuota?.remaining.toLocaleString() || "—"}
                    </span>{" "}
                    tokens
                  </p>
                  <p>
                    Siklus Reset:{" "}
                    <span className="font-bold">
                      {llmQuota?.cycle_days === 1 ? "Setiap Hari (08:00 WIB)" : `${llmQuota?.cycle_days || 0} Hari`}
                    </span>
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    Reset berikutnya:{" "}
                    {llmQuota
                      ? new Date(llmQuota.reset_at).toLocaleString("id-ID")
                      : "—"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============ SCRAPE RUN HISTORY TABLE ============ */}
        {/* Source: /logs/runs */}
        {runStats.length > 0 && (
          <div className="bg-white border rounded-xl shadow-sm overflow-hidden mb-8">
            <div className="p-6 border-b">
              <h3 className="text-xl font-bold">📋 Riwayat Scrape Runs</h3>
              <p className="text-sm text-gray-600 mt-1">
                Detail setiap scraping execution
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Run ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Branch
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Source
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      URLs Found
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Valid
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Failed
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Duration
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {runStats.slice(0, 20).map((run: BackendRunStats) => (
                    <tr
                      key={run.run_id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm font-mono text-gray-600">
                        {run.run_id.slice(0, 16)}…
                      </td>
                      <td className="px-6 py-4 text-sm">{run.branch_id}</td>
                      <td className="px-6 py-4 text-sm">{run.source_id}</td>
                      <td className="px-6 py-4 text-sm">
                        {run.urls_discovered}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-green-600">
                        {run.articles_valid}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-red-600">
                        {run.articles_failed}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {run.duration_seconds
                          ? `${Math.round(run.duration_seconds)}s`
                          : "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 text-xs font-semibold rounded-full border ${
                            run.status === "completed"
                              ? "bg-green-100 text-green-700 border-green-200"
                              : run.status === "failed"
                                ? "bg-red-100 text-red-700 border-red-200"
                                : "bg-yellow-100 text-yellow-700 border-yellow-200"
                          }`}
                        >
                          {run.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============ ACTIVITY LOGS ============ */}
        {/* Source: /logs */}
        <div className="mb-8">
          <ActivityLogTable logs={recentLogs} />
        </div>

        <div className="mb-8">
          <FullActivityLog logs={activityLogs} />
        </div>

        <ScrollToTopButton />
      </div>
    </div>
  );
}
