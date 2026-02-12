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
      tokens: Math.floor(Math.random() * 50000) + 10000,
      cost: parseFloat((Math.random() * 5 + 1).toFixed(2)),
      requests: Math.floor(Math.random() * 200) + 50,
    });
  }
  
  return data;
};

// Generate mock activity logs (lebih banyak data)
export const generateMockActivityLogs = (count: number = 100): ActivityLog[] => {
  const actions = [
    "Generate AI Summary",
    "Fetch Weather Data",
    "Generate Article Content",
    "Fetch News Articles",
    "Update Article Cache",
    "Process User Request",
    "Generate Image Description",
    "Translate Content",
    "Scrape Web Content",
    "Analyze Sentiment",
  ];
  
  const cabang = [
    "Samarinda",
    "Balikpapan",
    "Tarakan",
    "Pontianak",
    "Bontang",
    "Berau",
    "Kutai",
    "Sangata",
  ];
  
  const models = ["gemini-pro", "gemini-1.5-flash", "gpt-3.5-turbo", "gpt-4", "N/A"];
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
