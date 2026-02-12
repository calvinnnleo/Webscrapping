import { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { StatCard } from "@/components/analytics/statCard";
import { ActivityLogTable } from "@/components/analytics/ActivityLogTable";
import { FullActivityLog } from "@/components/analytics/FullActivityLog";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import {
  generateMockTokenUsage,
  mockActivityLogs,
  allActivityLogs,
} from "@/constants/mockAnalytics";
import type { TimeRange, UsageStats } from "@/types/analytics";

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

// Custom tooltip component - moved outside to avoid recreation during render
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

export function Analytics() {
  const [timeRange, setTimeRange] = useState<TimeRange>("daily");
  const allData = useMemo(() => generateMockTokenUsage(), []);

  // Filter data berdasarkan time range
  const filteredData = useMemo(() => {
    const today = new Date();
    const startDate = new Date();

    switch (timeRange) {
      case "daily":
        startDate.setDate(today.getDate() - 30); // 30 hari
        break;
      case "weekly":
        startDate.setDate(today.getDate() - 90); // ~13 minggu
        return allData
          .filter((d) => new Date(d.date) >= startDate)
          .reduce((acc: typeof allData, curr, index: number) => {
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
        startDate.setMonth(today.getMonth() - 12); // 12 bulan
        return allData
          .filter((d) => new Date(d.date) >= startDate)
          .reduce((acc: typeof allData, curr) => {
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
        // Grouping by year
        return allData.reduce((acc: typeof allData, curr) => {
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

    return allData.filter((d) => new Date(d.date) >= startDate);
  }, [timeRange, allData]);

  // Hitung statistik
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Analytics Dashboard</h1>
          <p className="text-lg text-gray-600">
            Monitoring penggunaan token AI dan aktivitas sistem
          </p>
        </div>

        {/* Time Range Selector */}
        <div className="bg-white border rounded-xl p-6 mb-8 shadow-sm">
          <div className="flex flex-wrap gap-3">
            {timeRangeButtons.map((btn) => (
              <button
                key={btn.value}
                onClick={() => setTimeRange(btn.value)}
                className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                  timeRange === btn.value
                    ? "bg-blue-600 text-white shadow-md"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Tokens"
            value={stats.totalTokens.toLocaleString()}
            subtitle={`Periode: ${timeRangeButtons.find((b) => b.value === timeRange)?.label}`}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
            trend={{ value: 12.5, isPositive: true }}
          />
          
          <StatCard
            title="Total Cost"
            value={`$${stats.totalCost.toFixed(2)}`}
            subtitle="Biaya API"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            trend={{ value: 8.3, isPositive: false }}
          />
          
          <StatCard
            title="Total Requests"
            value={stats.totalRequests.toLocaleString()}
            subtitle="API Calls"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            }
            trend={{ value: 15.7, isPositive: true }}
          />
          
          <StatCard
            title="Avg Tokens/Request"
            value={Math.round(stats.avgTokensPerRequest).toLocaleString()}
            subtitle="Rata-rata efisiensi"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            }
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Token Usage Line Chart */}
          <div className="bg-white border rounded-xl p-6 shadow-sm">
            <h3 className="text-xl font-bold mb-4">Penggunaan Token</h3>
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
                  name="Tokens"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Cost Bar Chart */}
          <div className="bg-white border rounded-xl p-6 shadow-sm">
            <h3 className="text-xl font-bold mb-4">Biaya API</h3>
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
                <Bar dataKey="cost" fill="#10b981" name="Cost ($)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Requests Area Chart */}
          <div className="bg-white border rounded-xl p-6 shadow-sm lg:col-span-2">
            <h3 className="text-xl font-bold mb-4">Jumlah Request API</h3>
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
                  name="Requests"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Activity Logs (Recent) */}
        <div className="mb-8">
          <ActivityLogTable logs={mockActivityLogs} />
        </div>

        {/* Full Activity Logs */}
        <div className="mb-8">
          <FullActivityLog logs={allActivityLogs} />
        </div>

        <ScrollToTopButton />
      </div>
    </div>
  );
}
