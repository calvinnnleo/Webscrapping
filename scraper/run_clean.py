"""
Clean content_text → clean_text for all scraped articles.

Cleaning steps:
1. Unicode normalization (NFKC, zero-width chars, BOM)
2. Whitespace normalization (multi-space, multi-newline)
3. Boilerplate line removal (ads, editor, copyright)
4. Section removal (Rekomendasi, Baca Juga, Tags)
5. Consecutive duplicate line removal
6. Save clean_text back to database

Usage:
    python run_clean.py              # clean all pending articles
    python run_clean.py --limit 100  # clean max 100 articles
    python run_clean.py --dry-run    # preview without saving
"""

import re
import sys
import os
import logging
import unicodedata
from typing import Optional

# Setup paths
sys.path.insert(0, os.path.dirname(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


# ==================== Normalization Helpers ====================

_ZW_CHARS = re.compile(r"[\u200B-\u200F\uFEFF]")  # zero-width + BOM
_MULTI_SPACE = re.compile(r"[ \t]+")
_MULTI_NL = re.compile(r"\n{3,}")


def _nfkc(s: str) -> str:
    return unicodedata.normalize("NFKC", s)


def _normalize(text: str) -> str:
    if not text:
        return ""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = _nfkc(text)
    text = _ZW_CHARS.sub("", text)
    lines = []
    for ln in text.split("\n"):
        ln = ln.replace("\xa0", " ")
        ln = _MULTI_SPACE.sub(" ", ln).strip()
        lines.append(ln)
    text = "\n".join(lines)
    text = _MULTI_NL.sub("\n\n", text).strip()
    return text


# ==================== Boilerplate Patterns ====================

DROP_LINE_PATTERNS = [
    r"^ADVERTISEMENT$",
    r"^SCROLL TO CONTINUE WITH CONTENT$",
    r"^\[Gambas:.*\]$",
    r"^(BACA JUGA|Baca juga)\s*:?\s*$",
    r"^(Lihat juga|RELATED|Related)\s*:?\s*$",
    r"^(Sumber|Source)\s*:.*$",
    r"^(Penulis|Reporter|Editor|Kontributor)\s*:.*$",
    r"^Copyright\s+.*$",
    r"^All rights reserved\.?$",
    r"^Dapatkan update berita.*$",
    r"^Ikuti kami di.*$",
    r"^Follow kami.*$",
    r"^Gabung\s+.*\+$",
    r"^Dukung keberlanjutan.*$",
    r"^KOMPAS\.com\s+berkomitmen.*$",
    r"^Cek Berita dan Artikel.*$",
    r"^\(\w+/\w+\)$",  # photo credit patterns like (AP/Reuters)
]
DROP_LINE_RE = re.compile("|".join(f"(?:{p})" for p in DROP_LINE_PATTERNS), re.IGNORECASE)

# ==================== Section Drops ====================

SECTION_STARTERS = [
    re.compile(r"^Rekomendasi$", re.IGNORECASE),
    re.compile(r"^(Baca juga|BACA JUGA)\s*:?\s*$", re.IGNORECASE),
    re.compile(r"^(Topik|Tag|Tags)\s*:?\s*$", re.IGNORECASE),
    re.compile(r"^(Simak juga|Baca berita|Baca selengkapnya|Selengkapnya)\b.*$", re.IGNORECASE),
    re.compile(r"^(Artikel Terkait|Berita Terkait)\s*:?\s*$", re.IGNORECASE),
    re.compile(r"^(Berita Populer|Berita Pilihan|Terpopuler)\s*:?\s*$", re.IGNORECASE),
]

DROP_TO_END_BY_SOURCE = {
    "prokal_balikpapan",
}


def _looks_like_headline(line: str) -> bool:
    if not line:
        return False
    if len(line) <= 120 and not line.endswith("."):
        if any(p in line for p in [":", "?", "!", "–", "—", "-"]):
            return True
        wc = len(line.split())
        if 3 <= wc <= 18:
            return True
    return False


# ==================== Core Cleaning Function ====================

def clean_content_text(text: str, source_id: Optional[str] = None) -> str:
    """
    Clean scraped article text for summarization.
    - removes boilerplate lines
    - removes recommendation/related sections
    - deduplicates consecutive duplicate lines
    - normalizes whitespace & unicode
    """
    text = _normalize(text)
    if not text:
        return ""

    lines = text.split("\n")
    out = []
    i = 0

    while i < len(lines):
        ln = lines[i].strip()

        if not ln:
            out.append("")
            i += 1
            continue

        # Drop boilerplate lines
        if DROP_LINE_RE.match(ln):
            i += 1
            continue

        # Drop-to-end for certain sources
        if source_id in DROP_TO_END_BY_SOURCE and re.match(r"^Rekomendasi$", ln, re.IGNORECASE):
            break

        # Section removal
        started_section = False
        for starter in SECTION_STARTERS:
            if starter.match(ln):
                started_section = True
                i += 1
                skipped = 0
                while i < len(lines) and skipped < 60:
                    nxt = lines[i].strip()
                    if not nxt:
                        i += 1
                        skipped += 1
                        continue
                    if _looks_like_headline(nxt):
                        i += 1
                        skipped += 1
                        continue
                    break
                break

        if started_section:
            continue

        out.append(ln)
        i += 1

    # Remove consecutive duplicates
    dedup = []
    prev = None
    for ln in out:
        if ln and prev == ln:
            continue
        dedup.append(ln)
        prev = ln

    cleaned = "\n".join(dedup)
    cleaned = _normalize(cleaned)
    return cleaned


def cap_for_llm(cleaned_text: str, max_chars: int = 12000) -> str:
    """Cap text length for LLM input."""
    if len(cleaned_text) <= max_chars:
        return cleaned_text
    return cleaned_text[:max_chars].rstrip() + "\n\n[...dipotong karena panjang...]"


# ==================== Database Integration ====================

def run_cleaning(limit: int = 0, dry_run: bool = False):
    """
    Main function: fetch articles without clean_text, clean them, save back.

    Args:
        limit: Max articles to process (0 = all)
        dry_run: If True, only print results without saving
    """
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), '..', 'backend', '.env'))

    DB_URL = os.getenv("DATABASE_URL", "postgresql://postgres:cubecult@localhost:5432/webscrap")

    from backend.app.repository import ArticleRepository

    repo = ArticleRepository(DB_URL)

    # Fetch articles needing cleaning
    fetch_limit = limit if limit > 0 else 5000
    articles = repo.get_articles_needing_clean(limit=fetch_limit)

    if not articles:
        logger.info("No articles need cleaning. All clean_text already populated.")
        return

    logger.info(f"Found {len(articles)} articles to clean")

    updates = []
    cleaned_count = 0
    empty_count = 0
    error_count = 0

    for i, article in enumerate(articles):
        try:
            if not article.content_text:
                empty_count += 1
                continue

            cleaned = clean_content_text(article.content_text, source_id=article.source_id)

            if not cleaned:
                empty_count += 1
                logger.warning(f"  Article {article.id}: cleaning resulted in empty text")
                continue

            if dry_run:
                # Preview mode
                title = article.title[:60] if article.title else "N/A"
                original_len = len(article.content_text)
                clean_len = len(cleaned)
                reduction = ((original_len - clean_len) / original_len * 100) if original_len > 0 else 0
                print(f"  [{i+1}] ID={article.id} | {title}")
                print(f"       Original: {original_len} chars → Clean: {clean_len} chars ({reduction:.1f}% reduced)")
                if i < 3:  # Show first 3 previews
                    print(f"       Preview: {cleaned[:150]}...")
                    print()
            else:
                updates.append({"id": article.id, "clean_text": cleaned})

            cleaned_count += 1

        except Exception as e:
            error_count += 1
            logger.error(f"  Article {article.id} cleaning error: {e}")

        # Progress log every 100
        if (i + 1) % 100 == 0:
            logger.info(f"  Progress: {i+1}/{len(articles)} processed")

    # Save to database
    if not dry_run and updates:
        logger.info(f"Saving {len(updates)} cleaned articles to database...")

        # Process in batches of 100
        batch_size = 100
        total_updated = 0
        total_failed = 0

        for batch_start in range(0, len(updates), batch_size):
            batch = updates[batch_start:batch_start + batch_size]
            result = repo.update_clean_text_bulk(batch)
            total_updated += result["updated"]
            total_failed += result["failed"]

        logger.info(f"Database update: {total_updated} updated, {total_failed} failed")

    # Summary
    print(f"\n{'='*50}")
    print(f"Cleaning Summary")
    print(f"{'='*50}")
    print(f"  Total articles:  {len(articles)}")
    print(f"  Cleaned:         {cleaned_count}")
    print(f"  Empty/skipped:   {empty_count}")
    print(f"  Errors:          {error_count}")
    if not dry_run and updates:
        print(f"  Saved to DB:     {total_updated}")
    elif dry_run:
        print(f"  Mode:            DRY RUN (nothing saved)")
    print(f"{'='*50}")


# ==================== CLI ====================

if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Clean content_text → clean_text for all articles")
    parser.add_argument("--limit", type=int, default=0, help="Max articles to process (0=all)")
    parser.add_argument("--dry-run", action="store_true", help="Preview without saving")

    args = parser.parse_args()

    run_cleaning(limit=args.limit, dry_run=args.dry_run)
