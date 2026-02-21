/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo, useEffect, useCallback } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { StatCard } from "@/components/analytics/StatCard";
import { ActivityLogTable } from "@/components/analytics/ActivityLogTable";
import { FullActivityLog } from "@/components/analytics/FullActivityLog";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import type { TimeRange, UsageStats, ActivityLog, TokenUsage } from "@/types/analytics";

import {
  fetchDashboardStats,
  fetchActivityLogs,
  fetchRunStats,
  runStatsToTokenUsage,
  type DashboardStats,
  type BackendRunStats,
} from "@/services/analyticsService";

// Fallback mock generators
import {
  generateMockTokenUsage,
  generateMockActivityLogs,
} from "@/constants/mockAnalytics";

interface PayloadItem {
  color?: string;
  name?: string;
  value?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: PayloadItem[];
  label?: string | number;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border-2 rounded-lg p-4 shadow-lg">
        <p className="font-semibold mb-2">{label}</p>
        {payload.map((entry: PayloadItem, index: number) => (
          <p key={index} style={{ color: entry.color }} className="text-sm">
            {entry.name}: {entry.value?.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export function Analytics() {
  const [timeRange, setTimeRange] = useState<TimeRange>("daily");

  // Real data states
  const [dashStats, setDashStats] = useState<DashboardStats | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [runStats, setRunStats] = useState<BackendRunStats[]>([]);
  const [tokenData, setTokenData] = useState<TokenUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);

  // Load data from backend
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [stats, logs, runs] = await Promise.all([
        fetchDashboardStats(),
        fetchActivityLogs(200),
        fetchRunStats(100),
      ]);

      setDashStats(stats);
      setActivityLogs(logs);
      setRunStats(runs);
      setTokenData(runStatsToTokenUsage(runs));
      setUsingMock(false);
    } catch (err) {
      console.warn("Analytics API unavailable, using mock data", err);

      // Fallback: use mock data
      setDashStats({
<<<<<<< HEAD
        totalArticles: 0,
        totalRuns: 0,
        completedRuns: 0,
        failedRuns: 0,
        successRate: 0,
        totalErrors: 0,
        summaryPending: 0,
        summaryDone: 0,
        summaryFailed: 0,
        articlesByBranch: [],
=======
        totalArticles: 737,
        totalRuns: 12,
        completedRuns: 10,
        failedRuns: 2,
        successRate: 83.3,
        totalErrors: 5,
        summaryPending: 500,
        summaryDone: 200,
        summaryFailed: 37,
        articlesByBranch: [
          { branch: "Balikpapan", count: 350 },
          { branch: "Makassar", count: 200 },
          { branch: "Medan", count: 187 },
        ],
>>>>>>> origin/calvin
      });
      setActivityLogs(generateMockActivityLogs(200));
      setTokenData(generateMockTokenUsage());
      setUsingMock(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Use real token data if we have runs, otherwise fallback
  const chartSource = tokenData.length > 0 ? tokenData : generateMockTokenUsage();

  // Filter chart data by time range
  const filteredData = useMemo(() => {
    const today = new Date();
    const startDate = new Date();

    switch (timeRange) {
      case "daily":
        startDate.setDate(today.getDate() - 30);
        break;
      case "weekly":
        startDate.setDate(today.getDate() - 90);
        return chartSource
          .filter((d) => new Date(d.date) >= startDate)
          .reduce((acc: typeof chartSource, curr, index: number) => {
            const weekIndex = Math.floor(index / 7);
            if (!acc[weekIndex]) {
              acc[weekIndex] = {
                date: `Week ${weekIndex + 1}`,
                tokens: 0,
                cost: 0,
                requests: 0,
              };
            }
            acc[weekIndex].tokens += curr.tokens;
            acc[weekIndex].cost += curr.cost;
            acc[weekIndex].requests += curr.requests;
            return acc;
          }, []);
      case "monthly":
        startDate.setMonth(today.getMonth() - 12);
        return chartSource
          .filter((d) => new Date(d.date) >= startDate)
          .reduce((acc: typeof chartSource, curr) => {
            const month = new Date(curr.date).toLocaleDateString("id-ID", {
              year: "numeric",
              month: "short",
            });
            const existing = acc.find((item) => item.date === month);
            if (existing) {
              existing.tokens += curr.tokens;
              existing.cost += curr.cost;
              existing.requests += curr.requests;
            } else {
              acc.push({
                date: month,
                tokens: curr.tokens,
                cost: curr.cost,
                requests: curr.requests,
              });
            }
            return acc;
          }, []);
      case "yearly":
        return chartSource.reduce((acc: typeof chartSource, curr) => {
          const year = new Date(curr.date).getFullYear().toString();
          const existing = acc.find((item) => item.date === year);
          if (existing) {
            existing.tokens += curr.tokens;
            existing.cost += curr.cost;
            existing.requests += curr.requests;
          } else {
            acc.push({
              date: year,
              tokens: curr.tokens,
              cost: curr.cost,
              requests: curr.requests,
            });
          }
          return acc;
        }, []);
      default:
        startDate.setDate(today.getDate() - 30);
    }

    return chartSource.filter((d) => new Date(d.date) >= startDate);
  }, [timeRange, chartSource]);

  // Compute chart stats
  const stats: UsageStats = useMemo(() => {
    const totalTokens = filteredData.reduce((sum, d) => sum + d.tokens, 0);
    const totalCost = filteredData.reduce((sum, d) => sum + d.cost, 0);
    const totalRequests = filteredData.reduce((sum, d) => sum + d.requests, 0);

    return {
      totalTokens,
      totalCost,
      totalRequests,
      avgTokensPerRequest: totalRequests > 0 ? totalTokens / totalRequests : 0,
    };
  }, [filteredData]);

  const timeRangeButtons: { value: TimeRange; label: string }[] = [
    { value: "daily", label: "Harian" },
    { value: "weekly", label: "Mingguan" },
    { value: "monthly", label: "Bulanan" },
    { value: "yearly", label: "Tahunan" },
  ];

  // Recent logs for the small table
  const recentLogs = activityLogs.slice(0, 5);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Analytics Dashboard</h1>
            <p className="text-lg text-gray-600">
              Monitoring scraping, LLM summarization, dan aktivitas sistem
            </p>
          </div>
          <div className="flex items-center gap-3">
            {usingMock && (
              <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                Data contoh
              </span>
            )}
            <button
              onClick={loadData}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-all"
            >
              {loading ? "Loading..." : "🔄 Refresh"}
            </button>
          </div>
        </div>

        {/* ============ OVERVIEW STAT CARDS ============ */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Artikel"
            value={dashStats?.totalArticles.toLocaleString() || "—"}
            subtitle="Di database"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
              </svg>
            }
          />

          <StatCard
            title="Total Scrape Runs"
            value={dashStats?.totalRuns.toLocaleString() || "—"}
            subtitle={`${dashStats?.completedRuns || 0} berhasil, ${dashStats?.failedRuns || 0} gagal`}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            }
            trend={dashStats?.successRate ? { value: dashStats.successRate, isPositive: dashStats.successRate > 50 } : undefined}
          />

          <StatCard
            title="Summary Done"
            value={dashStats?.summaryDone.toLocaleString() || "—"}
            subtitle={`${dashStats?.summaryPending || 0} pending`}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
          />

          <StatCard
            title="Total Errors"
            value={dashStats?.totalErrors.toLocaleString() || "0"}
            subtitle="Scrape errors"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            }
          />
        </div>

        {/* ============ ARTICLES BY BRANCH (Pie) + SUMMARY STATUS ============ */}
        {dashStats && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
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
                      {dashStats.articlesByBranch.map((_entry, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-500 text-center py-12">Belum ada data</p>
              )}
            </div>

            {/* Summary Status Breakdown */}
            <div className="bg-white border rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold mb-4">Status LLM Summary</h3>
              <div className="space-y-6">
                {/* Progress Bar */}
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Selesai</span>
                    <span className="font-bold text-green-600">{dashStats.summaryDone}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-green-500 h-4 rounded-full transition-all"
                      style={{ width: `${dashStats.totalArticles > 0 ? (dashStats.summaryDone / dashStats.totalArticles * 100) : 0}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Pending</span>
                    <span className="font-bold text-yellow-600">{dashStats.summaryPending}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-yellow-500 h-4 rounded-full transition-all"
                      style={{ width: `${dashStats.totalArticles > 0 ? (dashStats.summaryPending / dashStats.totalArticles * 100) : 0}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Gagal / Skip</span>
                    <span className="font-bold text-red-600">{dashStats.summaryFailed}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-red-500 h-4 rounded-full transition-all"
                      style={{ width: `${dashStats.totalArticles > 0 ? (dashStats.summaryFailed / dashStats.totalArticles * 100) : 0}%` }}
                    />
                  </div>
                </div>

                {/* Summary Info */}
                <div className="pt-4 border-t text-sm text-gray-600 space-y-1">
                  <p>Total artikel di DB: <span className="font-bold">{dashStats.totalArticles.toLocaleString()}</span></p>
                  <p>Provider LLM: <span className="font-bold">Gemini / Grok</span></p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============ TIME RANGE SELECTOR ============ */}
        <div className="bg-white border rounded-xl p-6 mb-8 shadow-sm">
          <div className="flex flex-wrap gap-3">
            {timeRangeButtons.map((btn) => (
              <button
                key={btn.value}
                onClick={() => setTimeRange(btn.value)}
                className={`px-6 py-3 rounded-lg font-semibold transition-all ${timeRange === btn.value
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* ============ CHART STAT CARDS ============ */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Artikel Scraped"
            value={stats.totalTokens.toLocaleString()}
            subtitle={`Periode: ${timeRangeButtons.find((b) => b.value === timeRange)?.label}`}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
          />

          <StatCard
            title="Runtime (menit)"
            value={stats.totalCost.toFixed(1)}
            subtitle="Total durasi scraping"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          />

          <StatCard
            title="Total Runs"
            value={stats.totalRequests.toLocaleString()}
            subtitle="Scrape executions"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            }
          />

          <StatCard
            title="Avg Artikel/Run"
            value={Math.round(stats.avgTokensPerRequest).toLocaleString()}
            subtitle="Rata-rata efisiensi"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            }
          />
        </div>

        {/* ============ CHARTS ============ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Articles Scraped Line Chart */}
          <div className="bg-white border rounded-xl p-6 shadow-sm">
            <h3 className="text-xl font-bold mb-4">Artikel Scraped</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="tokens"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Artikel"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Runtime Bar Chart */}
          <div className="bg-white border rounded-xl p-6 shadow-sm">
            <h3 className="text-xl font-bold mb-4">Runtime Scraping (menit)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar dataKey="cost" fill="#10b981" name="Runtime (min)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Runs Area Chart */}
          <div className="bg-white border rounded-xl p-6 shadow-sm lg:col-span-2">
            <h3 className="text-xl font-bold mb-4">Jumlah Scrape Runs</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={filteredData}>
                <defs>
                  <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="requests"
                  stroke="#8b5cf6"
                  fillOpacity={1}
                  fill="url(#colorRequests)"
                  name="Runs"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ============ SCRAPE RUN HISTORY TABLE ============ */}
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
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Run ID</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Branch</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Source</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">URLs Found</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Valid</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Failed</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Duration</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {runStats.slice(0, 20).map((run) => (
                    <tr key={run.run_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-mono text-gray-600">{run.run_id.slice(0, 16)}…</td>
                      <td className="px-6 py-4 text-sm">{run.branch_id}</td>
                      <td className="px-6 py-4 text-sm">{run.source_id}</td>
                      <td className="px-6 py-4 text-sm">{run.urls_discovered}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-green-600">{run.articles_valid}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-red-600">{run.articles_failed}</td>
                      <td className="px-6 py-4 text-sm">{run.duration_seconds ? `${Math.round(run.duration_seconds)}s` : "—"}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${run.status === "completed"
                          ? "bg-green-100 text-green-700 border-green-200"
                          : run.status === "failed"
                            ? "bg-red-100 text-red-700 border-red-200"
                            : "bg-yellow-100 text-yellow-700 border-yellow-200"
                          }`}>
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
