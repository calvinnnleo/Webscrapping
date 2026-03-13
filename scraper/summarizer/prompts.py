"""
Prompt templates for the 3-tier summarization pipeline.

Strategy untuk efisiensi dengan 1000+ artikel:
1. Article-level: Gunakan title + 2 kalimat pertama + tags → hemat token
2. Branch-level: Agregasi dari article summary JSON (bukan full text)
3. Global-level: Agregasi dari branch summary JSON

Setiap prompt meminta output JSON terstruktur agar mudah di-query
dari PostgreSQL JSONB.
"""

from __future__ import annotations

from typing import List, Optional


SYSTEM_PROMPT = """Analis berita PT SPIL (pelayaran & logistik). Temukan: 1. Peluang bisnis 2. Risiko 3. Tren 4. Info cabang. Jawab dlm B.Indonesia. Output HARUS JSON valid tanpa teks lain."""


def build_article_prompt(
    title: str,
    content_snippet: str,
    tags: Optional[List[str]] = None,
    author: Optional[str] = None,
    detected_location: Optional[str] = None,
    branch_name: Optional[str] = None,
) -> str:
    """
    Build prompt for single-article summarization.

    Strategi hemat token:
    - Hanya kirim title + snippet (~200 kata) bukan full article
    - Tags dan location sudah di-detect oleh classifier → bantu konteks
    """
    context_parts = []
    if tags:
        context_parts.append(f"Tags: {', '.join(tags)}")
    if detected_location:
        context_parts.append(f"Lokasi: {detected_location}")
    if branch_name:
        context_parts.append(f"Cabang: {branch_name}")
    context_str = " | ".join(context_parts) if context_parts else "Tidak ada konteks tambahan"

    return f"""Ringkas artikel dalam JSON.
JUDUL: {title}
{context_str}
{content_snippet}

JSON: {{"summary":"Ringkasan cepat (30-40 kata)","key_points":["Poin 1","Poin 2","Poin 3"],"spil_score":0.0,"spil_score_reason":"alasan maks 15 kata (jika skor > 0)","tags":["tag1"]}}
ATURAN PENTING:
- summary: Ringkasan cepat.
- key_points: TEPAT 3 poin penting singkat.
- spil_score: 0.0 sampai 1.0 (tingkat relevansi artikel thd bisnis SPIL).
- spil_score_reason: Jika spil_score = 0.0, kosongkan field ini (""). Jika > 0.0, berikan alasan relevansinya."""


def build_batch_article_prompt(
    articles: List[dict],
) -> str:
    """
    Build prompt for batch article summarization (up to ~10 articles at once).

    Strategi: Kirim beberapa artikel sekaligus untuk mengurangi jumlah API call.
    Setiap artikel direpresentasikan sebagai compact JSON agar hemat token.

    Args:
        articles: List of dicts with keys: id, title, snippet, tags, location
    """
    articles_text = []
    for i, art in enumerate(articles):
        loc = art.get("location", "") or ""
        loc_str = f" ({loc})" if loc else ""
        articles_text.append(
            f"[{art['id']}] {art['title']}{loc_str}: {art['snippet']}"
        )

    articles_block = "\n".join(articles_text)

    return f"""Ringkas {len(articles)} artikel.

{articles_block}

JSON array: {{"results":[{{"article_id":<ID>,"summary":"Ringkasan cepat (30-40 kata)","key_points":["Poin 1","Poin 2","Poin 3"],"spil_score":0.0,"spil_score_reason":"alasan maks 15 kata (jika skor > 0)","tags":["tag"]}}]}}
ATURAN PENTING:
- Harus {len(articles)} hasil.
- summary: Ringkasan cepat.
- key_points: TEPAT 3 poin penting singkat.
- spil_score: 0.0 sampai 1.0 (tingkat relevansi artikel thd bisnis SPIL).
- spil_score_reason: Jika spil_score = 0.0, kosongkan field ini (""). Jika > 0.0, berikan alasan relevansinya."""


def build_branch_summary_prompt(
    branch_name: str,
    period_label: str,
    article_summaries: List[dict],
) -> str:
    """
    Build prompt for branch-level weekly summary.

    Strategi: Input adalah article_summaries (JSONB) bukan full text.
    Ini sangat hemat token karena setiap article summary sudah compact.

    Args:
        branch_name: e.g. "Balikpapan"
        period_label: e.g. "3-10 Februari 2026"
        article_summaries: List of article summary JSONs
    """
    # Compact representation: hanya ambil field esensial
    compact_items = []
    for i, s in enumerate(article_summaries):
        item = {
            "title": s.get("summary", "N/A"),
            "score": s.get("spil_score", 0),
            "tags": s.get("tags", []),
        }
        compact_items.append(f"[{i+1}] {item['title']} (score={item['score']}, tags={item['tags']})")

    items_block = "\n".join(compact_items)

    return f"""Buat ringkasan mingguan untuk cabang {branch_name} periode {period_label}.
Berikut {len(article_summaries)} ringkasan artikel yang sudah diproses:

{items_block}

Berikan output JSON dengan format:
{{
  "branch": "{branch_name}",
  "period": "{period_label}",
  "executive_summary": "Ringkasan eksekutif 2-3 kalimat tentang situasi di wilayah ini",
  "total_articles": {len(article_summaries)},
  "high_relevance_count": 0,
  "top_opportunities": [
    {{
      "type": "kerjasama|tender|proyek|regulasi|lainnya",
      "desc": "Deskripsi peluang",
      "priority": "high|medium|low",
      "source_articles": [1, 2]
    }}
  ],
  "risk_alerts": [
    {{
      "type": "regulasi|kompetitor|bencana|ekonomi|lainnya",
      "desc": "Deskripsi risiko",
      "severity": "high|medium|low"
    }}
  ],
  "key_trends": ["Tren 1", "Tren 2"],
  "top_entities": {{
    "companies": ["Perusahaan paling sering disebut"],
    "locations": ["Lokasi penting"]
  }},
  "action_items": ["Rekomendasi aksi 1", "Rekomendasi aksi 2"],
  "tags": ["tag1", "tag2"]
}}

ATURAN:
- high_relevance_count: jumlah artikel dengan score >= 0.6
- Prioritaskan peluang kerjasama dan proyek infrastruktur
- Fokus pada hal-hal yang actionable untuk SPIL
- Jawab HANYA dengan JSON"""


def build_global_summary_prompt(
    period_label: str,
    branch_summaries: List[dict],
) -> str:
    """
    Build prompt for global weekly summary (all branches).

    Strategi: Input adalah branch summary JSONs, bukan article-level data.
    Level abstraksi tertinggi → paling hemat token.

    Args:
        period_label: e.g. "3-10 Februari 2026"
        branch_summaries: List of branch summary JSONs
    """
    branches_block = []
    for bs in branch_summaries:
        branch = bs.get("branch", "Unknown")
        exec_summary = bs.get("executive_summary", "N/A")
        opps = len(bs.get("top_opportunities", []))
        risks = len(bs.get("risk_alerts", []))
        branches_block.append(
            f"## {branch}\n"
            f"Summary: {exec_summary}\n"
            f"Peluang: {opps} | Risiko: {risks}\n"
            f"Tren: {', '.join(bs.get('key_trends', []))}"
        )

    branches_text = "\n\n".join(branches_block)

    return f"""Buat ringkasan eksekutif GLOBAL mingguan untuk semua cabang PT SPIL, periode {period_label}.
Berikut ringkasan per cabang:

{branches_text}

Berikan output JSON dengan format:
{{
  "period": "{period_label}",
  "executive_summary": "Ringkasan eksekutif global 3-4 kalimat",
  "total_branches": {len(branch_summaries)},
  "total_articles": 0,
  "highlights": [
    {{
      "branch": "Nama cabang",
      "highlight": "Hal paling penting dari cabang ini"
    }}
  ],
  "cross_branch_opportunities": [
    {{
      "desc": "Peluang yang melibatkan/mempengaruhi beberapa cabang",
      "branches_involved": ["Cabang1", "Cabang2"],
      "priority": "high|medium|low"
    }}
  ],
  "strategic_risks": [
    {{
      "desc": "Risiko strategis level nasional/regional",
      "severity": "high|medium|low",
      "affected_branches": ["Cabang1"]
    }}
  ],
  "industry_trends": ["Tren industri 1", "Tren 2"],
  "recommended_actions": [
    {{
      "action": "Rekomendasi aksi strategis",
      "priority": "high|medium|low",
      "target_branch": "all|nama_cabang"
    }}
  ],
  "tags": ["tag1", "tag2"]
}}

ATURAN:
- Fokus pada insight cross-branch dan tren makro
- Prioritaskan peluang kerjasama yang bisa ditindaklanjuti
- total_articles: jumlahkan dari semua cabang
- Jawab HANYA dengan JSON"""


class PromptBuilder:
    """Convenience class wrapping all prompt-building functions."""

    @staticmethod
    def article(
        title: str,
        content_snippet: str,
        tags: Optional[List[str]] = None,
        detected_location: Optional[str] = None,
        branch_name: Optional[str] = None,
    ) -> str:
        return build_article_prompt(title, content_snippet, tags, detected_location, branch_name)

    @staticmethod
    def batch_articles(articles: List[dict]) -> str:
        return build_batch_article_prompt(articles)

    @staticmethod
    def branch_summary(
        branch_name: str,
        period_label: str,
        article_summaries: List[dict],
    ) -> str:
        return build_branch_summary_prompt(branch_name, period_label, article_summaries)

    @staticmethod
    def global_summary(
        period_label: str,
        branch_summaries: List[dict],
    ) -> str:
        return build_global_summary_prompt(period_label, branch_summaries)

    @staticmethod
    def system() -> str:
        return SYSTEM_PROMPT
