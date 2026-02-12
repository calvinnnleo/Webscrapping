import type { TokenUsage, ActivityLog } from "@/types/analytics";

// Generate mock data untuk 365 hari terakhir
export const generateMockTokenUsage = (): TokenUsage[] => {
  const data: TokenUsage[] = [];
  const today = new Date();

  for (let i = 364; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    data.push({
      date: date.toISOString().split('T')[0],
      tokens: Math.floor(Math.random() * 50) + 10,      // articles scraped
      cost: parseFloat((Math.random() * 5 + 0.5).toFixed(2)), // runtime in minutes
      requests: Math.floor(Math.random() * 3) + 1,       // scrape runs
    });
  }

  return data;
};

// Generate mock activity logs with REAL branch & model names
export const generateMockActivityLogs = (count: number = 100): ActivityLog[] => {
  const actions = [
    "Scrape artikel baru",
    "Fetch cuaca BMKG",
    "Generate AI Summary",
    "Crawl listing page",
    "Extract artikel content",
    "Update cache artikel",
    "Validasi konten",
    "Scrape batch selesai",
    "Cek URL duplikat",
    "Clean text processing",
  ];

  const cabang = [
    "Balikpapan",
    "Makassar",
    "Medan",
  ];

  const models = ["gemini-pro", "gemini-1.5-flash", "grok-2", "N/A"];
  const statuses: ActivityLog["status"][] = ["success", "error", "pending"];

  const logs: ActivityLog[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const timestamp = new Date(now - i * 300000 - Math.random() * 300000);
    const action = actions[Math.floor(Math.random() * actions.length)];
    const selectedCabang = cabang[Math.floor(Math.random() * cabang.length)];
    const model = models[Math.floor(Math.random() * models.length)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const tokensUsed = model === "N/A" ? 0 : Math.floor(Math.random() * 3000) + 500;

    logs.push({
      id: `log-${i + 1}`,
      timestamp: timestamp.toISOString(),
      action,
      cabang: selectedCabang,
      status,
      tokensUsed,
      model,
    });
  }

  return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

// Recent logs untuk ditampilkan di atas
export const mockActivityLogs = generateMockActivityLogs(5);

// All logs untuk full log table
export const allActivityLogs = generateMockActivityLogs(200);
