"""
Database connection module for LLM worker.
Provides access to PostgreSQL database for fetching and updating articles.
"""

import os
from datetime import datetime
from typing import Optional

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session

# Load environment variables from backend/.env
env_path = os.path.join(os.path.dirname(__file__), "..", "..", "backend", ".env")
load_dotenv(env_path)

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:12345@localhost:5432/webscrap")

# Create engine and session factory
engine = create_engine(DATABASE_URL, echo=False, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def get_session() -> Session:
    """Get a new database session."""
    return SessionLocal()


def get_pending_articles(session: Session, limit: int = 10) -> list[dict]:
    """
    Fetch articles that are pending LLM processing.
    
    Args:
        session: Database session
        limit: Maximum number of articles to fetch
        
    Returns:
        List of article dictionaries with id, url, title, content_text, detected_location
    """
    query = text("""
        SELECT id, url, title, content_text, detected_location 
        FROM articles 
        WHERE summary_status = 'pending' 
          AND scrape_status = 'done'
          AND content_text IS NOT NULL
          AND title IS NOT NULL
        ORDER BY scraped_at DESC
        LIMIT :limit
    """)
    
    result = session.execute(query, {"limit": limit})
    articles = []
    for row in result:
        articles.append({
            "id": row[0],
            "url": row[1],
            "title": row[2],
            "content": row[3],
            "location": row[4] or ""
        })
    return articles


def update_article_summary(
    session: Session,
    article_id: int,
    summary: Optional[str] = None,
    is_relevant: Optional[bool] = None,
    relevance_score: Optional[float] = None,
    summary_model: str = "gemini",
    status: str = "done"
) -> None:
    """
    Update an article with LLM classification/summary results.
    
    Args:
        session: Database session
        article_id: ID of the article to update
        summary: Generated summary text
        is_relevant: Whether the article is relevant
        relevance_score: Confidence score (0-1)
        summary_model: Name of the LLM model used
        status: New summary_status value (done, failed, skipped)
    """
    query = text("""
        UPDATE articles 
        SET summary = :summary,
            summary_status = :status,
            summary_model = :model,
            summarized_at = :summarized_at,
            updated_at = :updated_at
        WHERE id = :article_id
    """)
    
    session.execute(query, {
        "article_id": article_id,
        "summary": summary,
        "status": status,
        "model": summary_model,
        "summarized_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    })


def mark_article_processing(session: Session, article_id: int) -> None:
    """Mark an article as currently being processed."""
    query = text("""
        UPDATE articles 
        SET summary_status = 'processing', updated_at = :updated_at
        WHERE id = :article_id
    """)
    session.execute(query, {"article_id": article_id, "updated_at": datetime.utcnow()})


def mark_article_failed(session: Session, article_id: int, error_message: str) -> None:
    """Mark an article as failed with an error message."""
    query = text("""
        UPDATE articles 
        SET summary_status = 'failed', 
            error_message = :error_message,
            updated_at = :updated_at
        WHERE id = :article_id
    """)
    session.execute(query, {
        "article_id": article_id, 
        "error_message": error_message,
        "updated_at": datetime.utcnow()
    })
