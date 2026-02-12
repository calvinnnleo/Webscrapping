export interface TokenUsage {
  date: string;
  tokens: number;
  cost: number;
  requests: number;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  action: string;
  cabang: string;
  status: "success" | "error" | "pending";
  tokensUsed: number;
  model: string;
}

export interface UsageStats {
  totalTokens: number;
  totalCost: number;
  totalRequests: number;
  avgTokensPerRequest: number;
}

export type TimeRange = "daily" | "weekly" | "monthly" | "yearly";
