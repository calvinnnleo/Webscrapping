"""
SQLite-based LLM response caching.
Avoids re-processing duplicate content across scraping runs.
"""

import json
import sqlite3
import os
from datetime import datetime
from pathlib import Path
from typing import Optional


# Cache database location
CACHE_DIR = Path(__file__).resolve().parents[2] / "data"
CACHE_DB = CACHE_DIR / "llm_cache.db"


def _ensure_db():
    """Ensure cache directory and database exist."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    
    conn = sqlite3.connect(str(CACHE_DB))
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS llm_cache (
            content_hash TEXT PRIMARY KEY,
            result_json TEXT NOT NULL,
            model_used TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            hit_count INTEGER DEFAULT 0
        )
    """)
    
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_cache_created 
        ON llm_cache(created_at)
    """)
    
    conn.commit()
    conn.close()


def get_cached_result(content_hash: str) -> Optional[dict]:
    """
    Look up a cached LLM result by content hash.
    
    Args:
        content_hash: Hash of the content (from compute_content_hash)
        
    Returns:
        Cached result dict if found, None otherwise
    """
    _ensure_db()
    
    conn = sqlite3.connect(str(CACHE_DB))
    cursor = conn.cursor()
    
    try:
        # Get cached result
        cursor.execute(
            "SELECT result_json, model_used FROM llm_cache WHERE content_hash = ?",
            (content_hash,)
        )
        row = cursor.fetchone()
        
        if row:
            # Update hit count
            cursor.execute(
                "UPDATE llm_cache SET hit_count = hit_count + 1 WHERE content_hash = ?",
                (content_hash,)
            )
            conn.commit()
            
            result = json.loads(row[0])
            result["_cached"] = True
            result["_cached_model"] = row[1]
            return result
        
        return None
        
    finally:
        conn.close()


def save_cached_result(content_hash: str, result: dict, model_used: str = None):
    """
    Save an LLM result to cache.
    
    Args:
        content_hash: Hash of the content
        result: LLM result dict to cache
        model_used: Name of the model that produced this result
    """
    _ensure_db()
    
    conn = sqlite3.connect(str(CACHE_DB))
    cursor = conn.cursor()
    
    try:
        # Remove internal cache markers before saving
        result_to_save = {k: v for k, v in result.items() if not k.startswith("_")}
        
        cursor.execute("""
            INSERT OR REPLACE INTO llm_cache (content_hash, result_json, model_used, created_at)
            VALUES (?, ?, ?, ?)
        """, (content_hash, json.dumps(result_to_save), model_used, datetime.utcnow()))
        
        conn.commit()
        
    finally:
        conn.close()


def get_cache_stats() -> dict:
    """Get cache statistics."""
    _ensure_db()
    
    conn = sqlite3.connect(str(CACHE_DB))
    cursor = conn.cursor()
    
    try:
        cursor.execute("SELECT COUNT(*), SUM(hit_count) FROM llm_cache")
        row = cursor.fetchone()
        
        return {
            "total_entries": row[0] or 0,
            "total_hits": row[1] or 0
        }
    finally:
        conn.close()


def clear_cache(older_than_days: int = None):
    """
    Clear the cache.
    
    Args:
        older_than_days: If specified, only clear entries older than this many days
    """
    _ensure_db()
    
    conn = sqlite3.connect(str(CACHE_DB))
    cursor = conn.cursor()
    
    try:
        if older_than_days:
            cursor.execute(
                "DELETE FROM llm_cache WHERE created_at < datetime('now', ?)",
                (f'-{older_than_days} days',)
            )
        else:
            cursor.execute("DELETE FROM llm_cache")
        
        conn.commit()
        return cursor.rowcount
        
    finally:
        conn.close()


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Manage LLM cache")
    parser.add_argument("--clear", action="store_true", help="Clear the entire cache")
    parser.add_argument("--stats", action="store_true", help="Show cache statistics")
    
    args = parser.parse_args()
    
    if args.clear:
        count = clear_cache()
        print(f"Cache cleared. {count} entries removed.") # Note: rowcount might be -1 depending on sqlite version/driver for delete without where, but usually verified.
        # Actually verify deletion
        stats = get_cache_stats()
        print(f"Remaining entries: {stats.get('total_entries', 0)}")
        
    if args.stats or not args.clear:
        stats = get_cache_stats()
        print("Cache Statistics:")
        print(f"  Total Entries: {stats.get('total_entries', 0)}")
        print(f"  Total Hits:    {stats.get('total_hits', 0)}")
        print(f"  Database:      {CACHE_DB}")
