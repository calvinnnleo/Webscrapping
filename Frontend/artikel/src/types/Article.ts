export interface Article {
  id: string;
  title: string;
  slug: string;
  summary: string;
  category: string[];   // Ubah dari string menjadi string[] untuk multiple categories
  cabang: string;       // Balikpapan, Makassar, Medan
  publishedAt: string;
  content?: string;     // Full article content
  author?: string;      // Article author
  image?: string;       // Article cover image
}
