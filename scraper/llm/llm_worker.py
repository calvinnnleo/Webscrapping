"""
LLM Worker - Processes articles from PostgreSQL database using LLM classification.
Respects token quota: stops processing when budget is exhausted (but finishes
the article currently in-flight).
"""

from .classifier import classify_article, QuotaExhaustedError
from .llm_client import get_quota_manager
from .db import (
    get_session,
    get_pending_articles,
    get_pending_count,
    update_article_summary,
    mark_batch_processing,
    mark_article_failed,
)


def run_llm(batch_size: int = 10, verbose: bool = True) -> int:
    """
    Process pending articles from the database using LLM classification.
    
    Quota logic:
      - Before each NEW article, check if token quota allows it.
      - If quota is exhausted, stop picking new articles.
      - An article already in-flight will finish before the worker stops.
    
    Args:
        batch_size: Number of articles to process in one batch
        verbose: Whether to print progress information
        
    Returns:
        Number of articles processed
    """
    session = get_session()
    quota = get_quota_manager()
    
    try:
        num_pending = get_pending_count(session)
        if num_pending == 0:
            if verbose:
                print("No pending articles to process.")
            return 0
        
        # Fetch pending articles from database
        articles = get_pending_articles(session, limit=batch_size)
        
        if not articles:
            if verbose:
                print("No pending articles found (race condition).")
            return 0
        
        # Mark batch as processing immediately
        article_ids = [a["id"] for a in articles]
        mark_batch_processing(session, article_ids)
        session.commit()
        
        if verbose:
            status = quota.get_status()
            print(f"Found {len(articles)} articles to process. (Total Pending: {num_pending})")
            print(f"Quota: {status['used']}/{status['limit']} tokens used (resets {status['reset_at']})\n")
        
        processed = 0
        failed = 0
        
        for idx, article in enumerate(articles, 1):
            article_id = article["id"]
            
            # ── Quota gate: do NOT start a new article if budget is spent ──
            if not quota.can_start_article():
                if verbose:
                    qs = quota.get_status()
                    print(f"\n[QUOTA] Token limit reached ({qs['used']}/{qs['limit']}). "
                          f"Stopping — will resume next cycle.")
                # Revert remaining articles back to pending
                remaining_ids = [a["id"] for a in articles[idx - 1:]]
                _revert_to_pending(session, remaining_ids)
                session.commit()
                break
            
            try:
                # Run LLM classification (with URL for caching)
                result = classify_article(
                    article["title"], 
                    article["content"], 
                    article["location"],
                    url=article.get("url")
                )
                
                # Check if this was a cached result
                is_cached = result.get("_cached", False)
                summary_parts = []
                if result.get("is_relevant") is not None:
                    summary_parts.append(f"Relevant: {result['is_relevant']}")
                if result.get("relevance_score") is not None:
                    summary_parts.append(f"Score: {result['relevance_score']}")
                if result.get("summary"):
                    summary_parts.append(f"Summary: {result['summary']}")
                if result.get("reason"):
                    summary_parts.append(f"Reason: {result['reason']}")
                if result.get("business_opportunity"):
                    summary_parts.append(f"Opp: {result['business_opportunity']}")
                if result.get("risk_alert"):
                    summary_parts.append(f"Risk: {result['risk_alert']}")
                
                summary_text = result.get("summary", "")
                if result.get("business_opportunity"):
                    summary_text += f"\nOpportunity: {result['business_opportunity']}"
                if result.get("risk_alert"):
                    summary_text += f"\nRisk: {result['risk_alert']}"
                
                if not summary_text:
                     summary_text = " | ".join(summary_parts) if summary_parts else result.get("raw", "")
                
                # Determine status based on relevance
                status = "done"
                # Keep status as 'done' even if not relevant, so we don't re-process
                
                # Construct summary_json structure matching the new schema
                summary_json = {
                    "one_liner": result.get("summary"),
                    "spil_relevance": {
                        "score": result.get("relevance_score"), 
                        "is_relevant": result.get("is_relevant"),
                        "model": result.get("model")
                    },
                    "opportunity_signals": [],
                    "risk_signals": [],
                    "key_points": [], # Placeholder as current prompt doesn't generate this separate list
                    "entities": {}
                }
                
                # Add signals if present
                if result.get("business_opportunity"):
                    summary_json["opportunity_signals"].append({
                        "desc": result.get("business_opportunity"),
                        "type": "opportunity"
                    })
                    
                if result.get("risk_alert"):
                    summary_json["risk_signals"].append({
                        "desc": result.get("risk_alert"),
                        "type": "risk"
                    })
                
                # Update article with results (JSONB)
                update_article_summary(
                    session,
                    article_id,
                    summary_json=summary_json,
                    status=status
                )
                session.commit()
                processed += 1
                
                if verbose:
                    cache_tag = " [CACHED]" if is_cached else ""
                    model_name = result.get("model") or result.get("_cached_model") or "unknown"
                    print(f"Article {idx} (ID: {article_id}):{cache_tag}")
                    print(f"  Title: {article['title'][:80]}...")
                    print(f"  Model: {model_name}")
                    if result.get("is_relevant") is not None:
                        print(f"  Relevant: {result['is_relevant']}")
                    if result.get("relevance_score") is not None:
                        print(f"  Score: {result['relevance_score']}")
                    if result.get("summary"):
                        print(f"  Summary: {result['summary']}")
                    if result.get("business_opportunity"):
                        print(f"  Opp: {result['business_opportunity']}")
                    if result.get("risk_alert"):
                        print(f"  Risk: {result['risk_alert']}")
                    print("-" * 40)
                    
            except QuotaExhaustedError:
                # User requested to stop if quota runs out
                if verbose:
                    print(f"\n[STOP] Quota exhausted for all providers. Stopping processing as requested.")
                break
                
            except Exception as e:
                # Mark as failed and continue with next article
                mark_article_failed(session, article_id, str(e))
                session.commit()
                failed += 1
                
                if verbose:
                    print(f"Article {idx} (ID: {article_id}): FAILED - {e}\n")
        
        if verbose:
            print(f"\nCompleted: {processed} processed, {failed} failed")
        
        return processed
            
    finally:
        session.close()


def _revert_to_pending(session, article_ids: list[int]) -> None:
    """Revert articles from 'processing' back to 'pending' when quota stops us."""
    if not article_ids:
        return
    from sqlalchemy import text
    from datetime import datetime
    session.execute(
        text("""
            UPDATE articles
            SET summary_status = 'pending', updated_at = :now
            WHERE id = ANY(:ids) AND summary_status = 'processing'
        """),
        {"ids": article_ids, "now": datetime.utcnow()},
    )
