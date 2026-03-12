/**
 * Article Service – talks to the FastAPI backend via the Vite proxy.
 *
 * All requests go to /api/* which Vite proxies to http://localhost:8000/*.
 */

import type {
    Article,
    ApiArticle,
    ArticleListResponse,
} from "@/types/Article";
import { mapApiArticle } from "@/types/Article";

const BASE = "/api";

/* ------------------------------------------------------------------ */
/*  Articles                                                           */
/* ------------------------------------------------------------------ */

export interface FetchArticlesParams {
    page?: number;
    pageSize?: number;
    branchId?: string;
    tag?: string;
    search?: string;
    summaryStatus?: string;
}

export interface PaginatedArticles {
    articles: Article[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

/**
 * Fetch a paginated list of articles with optional filters.
 */
export async function fetchArticles(
    params: FetchArticlesParams = {}
): Promise<PaginatedArticles> {
    const { page = 1, pageSize = 20, branchId, tag, search, summaryStatus } = params;

    // If there's a search query use the /articles/search endpoint
    if (search && search.trim().length >= 2) {
        const qs = new URLSearchParams({
            q: search.trim(),
            page: String(page),
            page_size: String(pageSize),
        });
        if (branchId && branchId !== "Semua Cabang") {
            qs.set("branch_id", branchId.toLowerCase());
        }

        const resp = await fetch(`${BASE}/articles/search?${qs}`);
        if (!resp.ok) throw new Error(`Search failed: ${resp.status}`);
        const data: ArticleListResponse = await resp.json();

        return {
            articles: data.items.map(mapApiArticle),
            total: data.total,
            page: data.page,
            pageSize: data.page_size,
            totalPages: data.total_pages,
        };
    }

    // Normal list endpoint
    const qs = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
    });

    if (branchId && branchId !== "Semua Cabang") {
        qs.set("branch_id", branchId.toLowerCase());
        qs.set("local_first", "false"); // strict filter
    }

    if (tag) {
        qs.set("tag", tag);
    }

    if (summaryStatus && summaryStatus !== 'all') {
        qs.set("summary_status", summaryStatus);
    }

    const resp = await fetch(`${BASE}/articles?${qs}`);
    if (!resp.ok) throw new Error(`Fetch articles failed: ${resp.status}`);
    const data: ArticleListResponse = await resp.json();

    return {
        articles: data.items.map(mapApiArticle),
        total: data.total,
        page: data.page,
        pageSize: data.page_size,
        totalPages: data.total_pages,
    };
}

/**
 * Fetch a single article by its numeric ID.
 */
export async function fetchArticleById(
    id: string | number
): Promise<Article | null> {
    try {
        const resp = await fetch(`${BASE}/articles/${id}`);
        if (!resp.ok) return null;
        const data: ApiArticle = await resp.json();
        return mapApiArticle(data);
    } catch {
        return null;
    }
}

/**
 * Fetch top relevant articles within the last week based on AI score.
 */
export async function fetchTopRelevantArticles(limit: number = 5, days: number = 7): Promise<Article[]> {
    try {
        const resp = await fetch(`${BASE}/articles/top-relevant?limit=${limit}&days=${days}`);
        if (!resp.ok) return [];
        const data: ApiArticle[] = await resp.json();
        return data.map(mapApiArticle);
    } catch {
        return [];
    }
}

/* ------------------------------------------------------------------ */
/*  Branches                                                           */
/* ------------------------------------------------------------------ */

export interface BranchInfo {
    id: string;
    name: string;
    articleCount: number;
}

export async function fetchBranches(): Promise<BranchInfo[]> {
    try {
        const resp = await fetch(`${BASE}/branches`);
        if (!resp.ok) return [];
        const data = await resp.json();
        return (data.items || []).map(
            (b: { id: string; name: string; article_count: number }) => ({
                id: b.id,
                name: b.name,
                articleCount: b.article_count,
            })
        );
    } catch {
        return [];
    }
}

export interface BranchStats {
    branch_id: string;
    branch_name: string;
    total_articles: number;
    done: number;
    failed: number;
    by_tag: Record<string, number>;
}

export async function fetchBranchStats(
    branchId: string
): Promise<BranchStats | null> {
    try {
        const resp = await fetch(`${BASE}/branches/${branchId}/stats`);
        if (!resp.ok) return null;
        return await resp.json();
    } catch {
        return null;
    }
}

/* ------------------------------------------------------------------ */
/*  Weather (from backend, not BMKG directly)                          */
/* ------------------------------------------------------------------ */

export interface BackendWeather {
    wind_speed: number;
    branch_id: string;
    city: string;
    temperature: number | null;
    humidity: number | null;
    weather_desc: string | null;
    forecast_date: string | null;
    scraped_at: string;
}

export async function fetchWeatherAll(): Promise<BackendWeather[]> {
    try {
        const resp = await fetch(`${BASE}/weather`);
        if (!resp.ok) return [];
        return await resp.json();
    } catch {
        return [];
    }
}

export async function fetchWeatherByBranch(
    branchId: string
): Promise<BackendWeather | null> {
    try {
        const resp = await fetch(`${BASE}/weather/${branchId}`);
        if (!resp.ok) return null;
        return await resp.json();
    } catch {
        return null;
    }
}

/* ------------------------------------------------------------------ */
/*  Aggregated Summaries (Global & Branch)                             */
/* ------------------------------------------------------------------ */

export interface AggregatedSummary {
    id: number;
    period_start: string | null;
    period_end: string | null;
    article_count: number;
    branch_count?: number; // Only for global summaries
    branch_id?: string;    // Only for branch summaries
    summary_json: any;
    summary_model: string;
    summarized_at: string | null;
}

export async function fetchGlobalSummaries(limit: number = 1): Promise<AggregatedSummary[]> {
    try {
        const resp = await fetch(`${BASE}/summaries/global?limit=${limit}`);
        if (!resp.ok) return [];
        const data = await resp.json();
        return data.summaries || [];
    } catch {
        return [];
    }
}

export async function fetchBranchSummaries(branchId?: string, limit: number = 1): Promise<AggregatedSummary[]> {
    try {
        const url = branchId ? `${BASE}/summaries/branches?branch_id=${branchId.toLowerCase()}&limit=${limit}` : `${BASE}/summaries/branches?limit=${limit}`;
        const resp = await fetch(url);
        if (!resp.ok) return [];
        const data = await resp.json();
        return data.summaries || [];
    } catch {
        return [];
    }
}
