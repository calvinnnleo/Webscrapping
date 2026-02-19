/**
 * articleService.ts — Talks to the FastAPI backend via the Vite proxy.
 * All requests go to /api/* which Vite proxies to http://localhost:8000/*.
 */

import type { Article, ApiArticle, ArticleListResponse } from "@/types/Article";
import { mapApiArticle } from "@/types/Article";
import { displayBranch, CITY_TO_BRANCH_ID } from "@/constants/branches";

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
}

export interface PaginatedArticles {
    articles: Article[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

/** Fetch a paginated list of articles with optional filters. */
export async function fetchArticles(
    params: FetchArticlesParams = {}
): Promise<PaginatedArticles> {
    const { page = 1, pageSize = 20, branchId, tag, search } = params;

    // Search path: use the dedicated /articles/search endpoint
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
        return toPaginated(data);
    }

    // Normal listing
    const qs = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
    });

    if (branchId && branchId !== "Semua Cabang") {
        qs.set("branch_id", branchId.toLowerCase());
        qs.set("local_first", "false");
    }

    if (tag) {
        qs.set("tag", tag);
    }

    const resp = await fetch(`${BASE}/articles?${qs}`);
    if (!resp.ok) throw new Error(`Fetch articles failed: ${resp.status}`);
    const data: ArticleListResponse = await resp.json();
    return toPaginated(data);
}

/** Fetch a single article by its numeric ID. Returns null if not found. */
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
                name: displayBranch(b.id),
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
/*  Weather (from backend, not BMKG directly)                         */
/* ------------------------------------------------------------------ */

export interface BackendWeather {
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
/*  Internal helpers                                                   */
/* ------------------------------------------------------------------ */

function toPaginated(data: ArticleListResponse): PaginatedArticles {
    return {
        articles: data.items.map(mapApiArticle),
        total: data.total,
        page: data.page,
        pageSize: data.page_size,
        totalPages: data.total_pages,
    };
}

// Re-export for convenience so callers don't need to import from constants
export { CITY_TO_BRANCH_ID, displayBranch };
