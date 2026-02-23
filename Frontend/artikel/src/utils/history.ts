/**
 * Article View History Utility
 * Uses localStorage to track article IDs and the last time they were viewed.
 */

const HISTORY_KEY = "spil_article_view_history";

export interface ViewRecord {
    articleId: string;
    viewedAt: string; // ISO string
}

/**
 * Save a view event to history.
 * If the article already exists, it updates the timestamp.
 */
export function saveViewHistory(articleId: string): void {
    try {
        const history = getViewHistory();
        const now = new Date().toISOString();

        // Remove existing record for this article if it exists
        const filteredHistory = history.filter(item => item.articleId !== articleId);

        // Add new record at the top
        const newHistory = [{ articleId, viewedAt: now }, ...filteredHistory].slice(0, 100); // Keep last 100

        localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
    } catch (error) {
        console.error("Failed to save view history:", error);
    }
}

/**
 * Get the full view history.
 */
export function getViewHistory(): ViewRecord[] {
    try {
        const raw = localStorage.getItem(HISTORY_KEY);
        if (!raw) return [];
        return JSON.parse(raw);
    } catch {
        return [];
    }
}

/**
 * Check if an article has been viewed and return the last view time.
 */
export function getLastViewed(articleId: string): string | null {
    const history = getViewHistory();
    const record = history.find(item => item.articleId === articleId);
    return record ? record.viewedAt : null;
}

/**
 * Format a relative time string (e.g., "5 menit yang lalu").
 */
export function formatRelativeTime(isoDate: string): string {
    const now = new Date();
    const date = new Date(isoDate);
    const diffInMs = now.getTime() - date.getTime();
    const diffInMins = Math.floor(diffInMs / (1000 * 60));

    if (diffInMins < 1) return "Baru saja";
    if (diffInMins < 60) return `${diffInMins} menit lalu`;

    const diffInHours = Math.floor(diffInMins / 60);
    if (diffInHours < 24) return `${diffInHours} jam lalu`;

    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} hari lalu`;
}
