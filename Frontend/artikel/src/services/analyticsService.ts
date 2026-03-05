/**
 * Analytics Service — fetch real scraping/LLM data from the backend.
 *
 * Backend endpoints used:
 *   GET /logs              → ScrapeLog[]          (activity log)
 *   GET /logs/errors       → ScrapeLog[]          (error-only logs)
 *   GET /logs/runs         → RunStats[]            (per-run statistics)
 *   GET /logs/stats/summary→ overall summary obj   (total runs, completed, failed…)
 *   GET /api/summaries/stats→ summary status counts (pending, done, failed)
 *   GET /branches          → branch list + article count
 */

import type { ActivityLog, TokenUsage } from "@/types/analytics";

const BASE = "/api";

/* ------------------------------------------------------------------ */
/*  Types matching backend response shapes                             */
/* ------------------------------------------------------------------ */

export interface BackendScrapeLog {
    id: number;
    run_id: string;
    source_id: string | null;
    branch_id: string | null;
    stage: string;
    level: string;       // INFO | WARNING | ERROR
    message: string;
    url: string | null;
    error_type: string | null;
    created_at: string;
}

export interface BackendRunStats {
    id: number;
    run_id: string;
    source_id: string;
    branch_id: string;
    urls_discovered: number;
    urls_new: number;
    articles_extracted: number;
    articles_valid: number;
    articles_failed: number;
    used_static: number;
    used_js_fallback: number;
    started_at: string;
    finished_at: string | null;
    duration_seconds: number | null;
    status: string;      // running | completed | failed
}

export interface LogsSummary {
    total_runs: number;
    completed_runs: number;
    failed_runs: number;
    success_rate: number;
    total_articles_scraped: number;
    total_errors: number;
}

export interface SummaryStats {
    summary_status: Record<string, number>;
    scrape_status: Record<string, number>;
    total_articles: number;
}

export interface BranchInfo {
    id: string;
    name: string;
    article_count: number;
}

/* ------------------------------------------------------------------ */
/*  Branch name helper                                                 */
/* ------------------------------------------------------------------ */

const BRANCH_DISPLAY: Record<string, string> = {
    balikpapan: "Balikpapan",
    makassar: "Makassar",
    medan: "Medan",
};

function branchDisplay(id: string | null): string {
    if (!id) return "N/A";
    return BRANCH_DISPLAY[id] || id;
}

/* ------------------------------------------------------------------ */
/*  Fetch helpers                                                      */
/* ------------------------------------------------------------------ */

export async function fetchLogsSummary(): Promise<LogsSummary> {
    const resp = await fetch(`${BASE}/logs/stats/summary`);
    if (!resp.ok) throw new Error(`fetchLogsSummary: ${resp.status}`);
    return resp.json();
}

export async function fetchSummaryStats(): Promise<SummaryStats> {
    const resp = await fetch(`${BASE}/api/summaries/stats`);
    if (!resp.ok) throw new Error(`fetchSummaryStats: ${resp.status}`);
    return resp.json();
}

export async function fetchBranches(): Promise<BranchInfo[]> {
    const resp = await fetch(`${BASE}/branches`);
    if (!resp.ok) return [];
    const data = await resp.json();
    return (data.items || []) as BranchInfo[];
}

/**
 * Fetch scrape logs and transform into ActivityLog[] for the existing table components.
 */
export async function fetchActivityLogs(limit = 200): Promise<ActivityLog[]> {
    const resp = await fetch(`${BASE}/logs?limit=${limit}`);
    if (!resp.ok) throw new Error(`fetchActivityLogs: ${resp.status}`);
    const logs: BackendScrapeLog[] = await resp.json();

    return logs.map((log) => mapScrapeLogToActivity(log));
}

/**
 * Fetch scrape run statistics.
 */
export async function fetchRunStats(limit = 50): Promise<BackendRunStats[]> {
    const resp = await fetch(`${BASE}/logs/runs?limit=${limit}`);
    if (!resp.ok) throw new Error(`fetchRunStats: ${resp.status}`);
    return resp.json();
}

/* ------------------------------------------------------------------ */
/*  Transform backend → frontend shapes                                */
/* ------------------------------------------------------------------ */

function mapScrapeLogToActivity(log: BackendScrapeLog): ActivityLog {
    // Map backend level → frontend status
    let status: ActivityLog["status"] = "success";
    if (log.level === "ERROR") status = "error";
    else if (log.level === "WARNING") status = "pending";

    return {
        id: `log-${log.id}`,
        timestamp: log.created_at,
        action: `[${log.stage}] ${log.message}`.slice(0, 80),
        cabang: branchDisplay(log.branch_id),
        status,
        tokensUsed: 0,       // scrape logs don't track tokens
        model: "N/A",        // scrape logs don't track model
    };
}

/**
 * Convert run stats into TokenUsage entries suitable for the charts.
 * Each run becomes one data point with tokens = articles_valid, requests = 1.
 */
export function runStatsToTokenUsage(runs: BackendRunStats[]): TokenUsage[] {
    // Group by date
    const byDate = new Map<string, TokenUsage>();

    for (const run of runs) {
        const date = run.started_at.split("T")[0]; // YYYY-MM-DD
        const existing = byDate.get(date);
        if (existing) {
            existing.tokens += run.articles_valid;
            existing.requests += 1;
            existing.cost += (run.duration_seconds || 0) / 60; // cost = runtime in minutes
        } else {
            byDate.set(date, {
                date,
                tokens: run.articles_valid,
                requests: 1,
                cost: (run.duration_seconds || 0) / 60,
            });
        }
    }

    // Sort chronologically
    return Array.from(byDate.values()).sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
}

/**
 * Build stat card data from backend responses.
 */
export interface DashboardStats {
    totalArticles: number;
    totalRuns: number;
    completedRuns: number;
    failedRuns: number;
    successRate: number;
    totalErrors: number;
    summaryPending: number;
    summaryDone: number;
    summaryFailed: number;
    articlesByBranch: { branch: string; count: number }[];
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
    const [logsSummary, summaryStats, branches] = await Promise.all([
        fetchLogsSummary().catch(() => null),
        fetchSummaryStats().catch(() => null),
        fetchBranches().catch(() => []),
    ]);

    return {
        totalArticles: summaryStats?.total_articles || 0,
        totalRuns: logsSummary?.total_runs || 0,
        completedRuns: logsSummary?.completed_runs || 0,
        failedRuns: logsSummary?.failed_runs || 0,
        successRate: logsSummary?.success_rate || 0,
        totalErrors: logsSummary?.total_errors || 0,
        summaryPending: summaryStats?.summary_status?.pending || 0,
        summaryDone: summaryStats?.summary_status?.done || 0,
        summaryFailed: summaryStats?.summary_status?.failed || 0,
        articlesByBranch: branches.map((b) => ({
            branch: branchDisplay(b.id),
            count: b.article_count,
        })),
    };
}

/* ------------------------------------------------------------------ */
/*  LLM Quota                                                         */
/* ------------------------------------------------------------------ */

export interface LLMQuota {
    used: number;
    limit: number;
    remaining: number;
    cycle_days: number;
    cycle_start: string;
    reset_at: string;
}

export async function fetchLLMQuota(): Promise<LLMQuota> {
    const resp = await fetch(`${BASE}/api/llm/quota`);
    if (!resp.ok) throw new Error(`fetchLLMQuota: ${resp.status}`);
    return resp.json();
}
