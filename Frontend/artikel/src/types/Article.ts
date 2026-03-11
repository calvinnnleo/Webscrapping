export interface Article {
  id: string;
  title: string;
  slug: string;
  summary: string;
  category: string[];      // Categories (array for multiple categories)
  cabang: string;        // Balikpapan, Makassar, Medan
  publishedAt: string;
  content?: string;      // Full article content
  author?: string;       // Article author
  image?: string;        // Article cover image / thumbnail
  url?: string;          // Original article URL
  summary_json?: any;    // Complete structured AI summary
  source_id?: string;
  tags?: string[];       // All tags including categories (array for multiple categories)
  summarized_at?: string;
}


/**
 * Raw article shape from the backend API
 */
export interface ApiArticle {
  id: number;
  url: string;
  title: string | null;
  content_text: string | null;
  summary: string | null;
  author: string | null;
  thumbnail_url: string | null;
  published_at: string | null;
  scraped_at: string;
  word_count: number;
  tags: string[] | null;
  summary_json: any | null;
  detected_location: string | null;
  source_id: string;
  branch_id: string;
  summary_status: string;
  summarized_at: string | null;
}


/**
 * Paginated response from backend
 */
export interface ArticleListResponse {
  items: ApiArticle[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}


/**
 * Branch mapping for display names
 */
const BRANCH_DISPLAY: Record<string, string> = {
  balikpapan: "Balikpapan",
  makassar: "Makassar",
  medan: "Medan",
};


/**
 * Generate a URL‑safe slug from article title + id
 */
function makeSlug(title: string | null, id: number): string {
  if (!title) return `article-${id}`;
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 60) + `-${id}`
  );
}


/**
 * Convert a backend ApiArticle into the frontend Article shape.
 */
export function mapApiArticle(api: ApiArticle): Article {
  // Use summary if available, otherwise take first ~200 chars of content
  let summaryText = api.summary || "";
  if (!summaryText && api.content_text) {
    summaryText =
      api.content_text.length > 200
        ? api.content_text.slice(0, 200) + "…"
        : api.content_text;
  }

  return {
    id: String(api.id),
    title: api.title || "(Tanpa judul)",
    slug: makeSlug(api.title, api.id),
    summary: summaryText,
    category: api.tags && api.tags.length > 0 ? api.tags : ["General"],  // All tags as array
    cabang: BRANCH_DISPLAY[api.branch_id] || api.branch_id,
    publishedAt: api.published_at || api.scraped_at,
    content: api.content_text || undefined,
    author: api.author || undefined,
    image: api.thumbnail_url || undefined,
    url: api.url,
    summary_json: api.summary_json,
    source_id: api.source_id,
    tags: api.tags || [],                    // All tags as array (includes categories)
    summarized_at: api.summarized_at || undefined,
  };
}
