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


SYSTEM_PROMPT = """Kamu adalah analis berita khusus PT SPIL (Salam Pacific Indonesia Lines), 
perusahaan pelayaran dan logistik terbesar di Indonesia bagian timur. 

Tugasmu adalah menganalisis berita untuk menemukan:
1. Peluang bisnis (kerjasama, tender, proyek baru)
2. Risiko/ancaman (regulasi baru, kompetitor, bencana alam)
3. Tren industri (logistik, pelabuhan, perdagangan, energi)
4. Informasi strategis untuk cabang-cabang SPIL

Selalu jawab dalam Bahasa Indonesia. Output HARUS berupa valid JSON tanpa teks tambahan."""


def build_article_prompt(
    title: str,
    content_snippet: str,
    tags: Optional[List[str]] = None,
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

    return f"""Analisis artikel berita berikut dan berikan ringkasan terstruktur dalam format JSON.

JUDUL: {title}
KONTEKS: {context_str}
ISI (dipotong):
{content_snippet}

Berikan output JSON dengan format PERSIS seperti ini:
{{
  "one_liner": "Ringkasan 1 kalimat singkat (maks 100 karakter)",
  "key_points": ["Poin kunci 1", "Poin kunci 2", "Poin kunci 3"],
  "spil_relevance": {{
    "score": 0.0,
    "reasons": ["Alasan relevansi dengan bisnis SPIL"]
  }},
  "opportunity_signals": [
    {{
      "type": "kerjasama|tender|proyek|regulasi|kompetitor|lainnya",
      "desc": "Deskripsi singkat peluang/ancaman",
      "who": "Pihak terkait",
      "where": "Lokasi",
      "when": "Kapan (jika disebutkan)",
      "confidence": 0.0
    }}
  ],
  "entities": {{
    "companies": ["Nama perusahaan yang disebutkan"],
    "locations": ["Nama lokasi"],
    "people": ["Nama orang penting"]
  }},
  "tags": ["tag1", "tag2"]
}}

ATURAN:
- spil_relevance.score: 0.0 (tidak relevan) sampai 1.0 (sangat relevan untuk SPIL)
- opportunity_signals: kosongkan array [] jika tidak ada sinyal
- confidence: 0.0-1.0 seberapa yakin tentang sinyal tersebut
- tags: kata kunci tematik (logistik, pelabuhan, perdagangan, kebijakan, infrastruktur, energi, dll)
- Jawab HANYA dengan JSON, tanpa teks lain"""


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
        tags_str = ", ".join(art.get("tags", [])) if art.get("tags") else "-"
        loc = art.get("location", "-") or "-"
        articles_text.append(
            f"[{i+1}] ID={art['id']}\n"
            f"Title: {art['title']}\n"
            f"Tags: {tags_str} | Lokasi: {loc}\n"
            f"Snippet: {art['snippet']}"
        )

    articles_block = "\n---\n".join(articles_text)

    return f"""Analisis {len(articles)} artikel berita berikut. Berikan ringkasan terstruktur untuk SETIAP artikel.

{articles_block}

Berikan output JSON array. SETIAP elemen harus sesuai format:
{{
  "results": [
    {{
      "article_id": <ID artikel>,
      "one_liner": "Ringkasan 1 kalimat singkat",
      "key_points": ["Poin 1", "Poin 2"],
      "spil_relevance": {{
        "score": 0.0,
        "reasons": ["Alasan"]
      }},
      "opportunity_signals": [
        {{
          "type": "kerjasama|tender|proyek|regulasi|kompetitor|lainnya",
          "desc": "Deskripsi",
          "who": "Pihak",
          "where": "Lokasi",
          "when": "Kapan",
          "confidence": 0.0
        }}
      ],
      "entities": {{
        "companies": [],
        "locations": [],
        "people": []
      }},
      "tags": ["tag1", "tag2"]
    }}
  ]
}}

ATURAN:
- Output HARUS berisi {len(articles)} hasil, satu per artikel
- spil_relevance.score: 0.0-1.0 (relevansi untuk PT SPIL - pelayaran & logistik)
- Jawab HANYA dengan JSON"""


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
            "title": s.get("one_liner", "N/A"),
            "score": s.get("spil_relevance", {}).get("score", 0),
            "tags": s.get("tags", []),
            "signals": len(s.get("opportunity_signals", [])),
        }
        compact_items.append(f"[{i+1}] {item['title']} (score={item['score']}, tags={item['tags']}, signals={item['signals']})")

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
