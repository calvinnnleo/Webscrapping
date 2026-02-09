"""
LLM Worker - Processes articles from PostgreSQL database using LLM classification.
"""

from .classifier import classify_article
from .db import (
    get_session,
    get_pending_articles,
    update_article_summary,
    mark_article_processing,
    mark_article_failed,
)


def run_llm(batch_size: int = 10, verbose: bool = True):
    """
    Process pending articles from the database using LLM classification.
    
    Args:
        batch_size: Number of articles to process in one batch
        verbose: Whether to print progress information
    """
    session = get_session()
    
    try:
        # Fetch pending articles from database
        articles = get_pending_articles(session, limit=batch_size)
        
        if not articles:
            if verbose:
                print("No pending articles to process.")
            return
        
        if verbose:
            print(f"Found {len(articles)} articles to process.\n")
        
        processed = 0
        failed = 0
        
        for idx, article in enumerate(articles, 1):
            article_id = article["id"]
            
            try:
                # Mark as processing
                mark_article_processing(session, article_id)
                session.commit()
                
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
                
                summary_text = " | ".join(summary_parts) if summary_parts else result.get("raw", "")
                
                # Determine status based on relevance
                status = "done"
                if result.get("is_relevant") is False:
                    status = "skipped"
                
                # Update article with results
                update_article_summary(
                    session,
                    article_id,
                    summary=summary_text,
                    is_relevant=result.get("is_relevant"),
                    relevance_score=result.get("relevance_score"),
                    status=status
                )
                session.commit()
                processed += 1
                
                if verbose:
                    cache_tag = " [CACHED]" if is_cached else ""
                    model_name = result.get("model") or result.get("_cached_model") or "unknown"
                    print(f"Article {idx} (ID: {article_id}):{cache_tag}")
                    print(f"  Title: {article['title'][:50]}...")
                    print(f"  Model: {model_name}")
                    if result.get("is_relevant") is not None:
                        print(f"  Relevant: {result['is_relevant']}")
                    if result.get("relevance_score") is not None:
                        print(f"  Score: {result['relevance_score']}")
                    if result.get("summary"):
                        print(f"  Summary: {result['summary'][:80]}...")
                    print()
                    
            except Exception as e:
                # Mark as failed and continue with next article
                mark_article_failed(session, article_id, str(e))
                session.commit()
                failed += 1
                
                if verbose:
                    print(f"Article {idx} (ID: {article_id}): FAILED - {e}\n")
        
        if verbose:
            print(f"\nCompleted: {processed} processed, {failed} failed")
            
    finally:
        session.close()


def run_llm_demo():
    """
    Demo function using hardcoded articles (for testing without database).
    """
    articles = [
        {
            "title": "Aktivitas ekspor batu bara meningkat di Pelabuhan Balikpapan",
            "content": "Peningkatan ekspor batu bara berdampak pada arus logistik nasional.",
            "location": "Balikpapan"
        },
        {
            "title": "Cuaca buruk menghambat pengiriman barang di Surabaya",
            "content": "BMKG memperingatkan adanya gelombang tinggi yang mengganggu aktivitas pelayaran.",
            "location": "Surabaya"
        },
        {
            "title": "Festival kuliner digelar di Jakarta",
            "content": "Acara ini diikuti oleh berbagai UMKM dari seluruh Indonesia.",
            "location": "Jakarta"
        }
    ]

    for idx, article in enumerate(articles, 1):
        result = classify_article(article["title"], article["content"], article["location"])
        print(f"\nArticle {idx}:")
        if result.get("is_relevant") is not None:
            print(f"  Relevant: {result.get('is_relevant')}")
        if result.get("relevance_score") is not None:
            print(f"  Relevance Score: {result.get('relevance_score', result.get('confidence', 0.0))}")
        if result.get("summary"):
            print(f"  Summary: {result['summary']}")
        if result.get("reason"):
            print(f"  Reason: {result['reason']}")
        if result.get("raw"):
            print(f"  Raw: {result['raw']}")
