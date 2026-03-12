"""
API endpoints for summary management.
"""

from __future__ import annotations

import os
import logging
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, BackgroundTasks
from pydantic import BaseModel

from ..deps import DATABASE_URL

logger = logging.getLogger(__name__)

router = APIRouter()

# ==================== Schemas ====================

class SummaryTriggerRequest(BaseModel):
    """Request to trigger summarization."""
    tier: str = "all"  # "articles", "branches", "global", "all"
    provider: str = "gemini"  # "gemini" or "groq"
    batch_size: int = 5
    limit: int = 200


class SummaryTriggerResponse(BaseModel):
    status: str
    message: str
    run_id: Optional[str] = None


# ==================== Helper ====================

def _get_article_repo():
    from ..repository import ArticleRepository
    return ArticleRepository(DATABASE_URL)


def _get_summary_repo():
    from ..repository import SummaryRepository
    return SummaryRepository(DATABASE_URL)


def _run_summary_pipeline(tier: str, provider: str, batch_size: int, limit: int):
    """Background task to run summary pipeline."""
    import sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
    sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scraper"))

    from summarizer.pipeline import SummaryPipeline, SummaryPipelineConfig

    config = SummaryPipelineConfig(
        database_url=DATABASE_URL,
        llm_provider=provider,
        article_batch_size=batch_size,
        article_fetch_limit=limit,
        run_article_summaries=tier in ("articles", "all"),
        run_branch_summaries=tier in ("branches", "all"),
        run_global_summaries=tier in ("global", "all"),
    )

    pipeline = SummaryPipeline(config)
    result = pipeline.run_all()
    logger.info(f"Summary pipeline completed: {result.run_id} in {result.duration_seconds:.1f}s")


# ==================== Endpoints ====================

def _run_scrape_pipeline(branch_id: str = None, source_id: str = None):
    """Background task to run scrape pipeline."""
    import sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
    sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scraper"))

    try:
        from scraper.orchestrator import ScrapeOrchestrator
        from config_loader import load_sources_config
        from config_schema import AppConfig

        config_path = Path(__file__).resolve().parents[3] / "scraper" / "scraper" / "config" / "sources.yaml"
        if config_path.exists():
            cfg = load_sources_config(config_path)
            orchestrator = ScrapeOrchestrator(cfg, DATABASE_URL)
            orchestrator.run_all()
            logger.info("Scrape pipeline completed successfully")
        else:
            logger.error(f"Config not found: {config_path}")
    except ImportError as e:
        logger.warning(f"Scraper modules not available: {e}")
        # Fallback: run the run_pipeline.py script directly
        import subprocess
        scraper_dir = str(Path(__file__).resolve().parents[3] / "scraper")
        try:
            result = subprocess.run(
                [sys.executable, "run_pipeline.py"],
                cwd=scraper_dir,
                capture_output=True,
                text=True,
                timeout=600
            )
            logger.info(f"Scrape pipeline via subprocess: exit={result.returncode}")
            if result.stdout:
                logger.info(f"Stdout: {result.stdout[-500:]}")
            if result.stderr:
                logger.warning(f"Stderr: {result.stderr[-500:]}")
        except Exception as sub_err:
            logger.error(f"Scrape subprocess failed: {sub_err}")
    except Exception as e:
        logger.error(f"Scrape pipeline error: {e}")


class ScrapeRequest(BaseModel):
    """Request to trigger scraping."""
    branch_id: Optional[str] = None
    source_id: Optional[str] = None


class ScrapeResponse(BaseModel):
    """Scrape trigger response."""
    run_id: str
    status: str
    message: str


@router.post("/scrape/trigger", response_model=ScrapeResponse)
def trigger_scrape(
    request: ScrapeRequest,
    background_tasks: BackgroundTasks,
):
    """
    Trigger web scraping pipeline as a background task.
    Scrapes articles from all configured sources.
    """
    run_id = f"scrape_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}"

    background_tasks.add_task(
        _run_scrape_pipeline,
        branch_id=request.branch_id,
        source_id=request.source_id,
    )

    # Log the trigger event
    try:
        from ..repository import ScrapeLogRepository
        log_repo = ScrapeLogRepository(DATABASE_URL)
        log_repo.log_info(
            run_id=run_id,
            stage="pipeline_trigger",
            message=f"[scrape_trigger] Mulai proses scraping via manual trigger"
        )
    except Exception as e:
        logger.warning(f"Failed to log scrape trigger: {e}")

    return ScrapeResponse(
        run_id=run_id,
        status="started",
        message="Scraping pipeline started in background",
    )


@router.post("/summaries/trigger", response_model=SummaryTriggerResponse)
def trigger_summary(
    request: SummaryTriggerRequest,
    background_tasks: BackgroundTasks,
):
    """
    Trigger LLM summarization pipeline as a background task.

    Tiers:
    - articles: Summarize pending articles (Tier 1)
    - branches: Generate branch weekly summaries (Tier 2)
    - global: Generate global weekly summary (Tier 3)
    - all: Run all tiers sequentially
    """
    if request.tier not in ("articles", "branches", "global", "all"):
        raise HTTPException(status_code=400, detail=f"Invalid tier: {request.tier}")
    if request.provider not in ("gemini", "groq"):
        raise HTTPException(status_code=400, detail=f"Invalid provider: {request.provider}")

    run_id = f"sum_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}"

    background_tasks.add_task(
        _run_summary_pipeline,
        tier=request.tier,
        provider=request.provider,
        batch_size=request.batch_size,
        limit=request.limit,
    )

    # Log the trigger event immediately for real-time visibility
    try:
        from ..repository import ScrapeLogRepository
        log_repo = ScrapeLogRepository(DATABASE_URL)
        log_repo.log_info(
            run_id=run_id,
            stage="pipeline_trigger",
            message=f"[summary_trigger] Mulai proses ringkasan AI ({request.tier}) via {request.provider}"
        )
    except Exception as e:
        logger.warning(f"Failed to log summary trigger: {e}")

    return SummaryTriggerResponse(
        status="started",
        message=f"Summary pipeline ({request.tier}) started in background using {request.provider}",
        run_id=run_id,
    )


@router.get("/summaries/stats")
def get_summary_stats():
    """Get summary statistics: how many articles pending, done, failed."""
    from sqlalchemy import create_engine, text as sa_text

    engine = create_engine(DATABASE_URL, pool_pre_ping=True)

    try:
        with engine.connect() as conn:
            # Total articles
            total = conn.execute(sa_text("SELECT COUNT(id) FROM articles")).scalar() or 0

            # Summary status breakdown
            summary_rows = conn.execute(
                sa_text("SELECT summary_status, COUNT(id) FROM articles GROUP BY summary_status")
            ).fetchall()
            summary_status = {row[0]: row[1] for row in summary_rows}

            # Scrape status breakdown
            scrape_rows = conn.execute(
                sa_text("SELECT scrape_status, COUNT(id) FROM articles GROUP BY scrape_status")
            ).fetchall()
            scrape_status = {row[0]: row[1] for row in scrape_rows}

        return {
            "summary_status": summary_status,
            "scrape_status": scrape_status,
            "total_articles": total,
        }
    finally:
        engine.dispose()


@router.get("/summaries/articles")
def get_article_summaries(
    branch_id: Optional[str] = Query(None, description="Filter by branch"),
    min_score: float = Query(0.0, description="Minimum SPIL relevance score"),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    """
    Get article summaries with optional filters.
    Returns articles that have been summarized (summary_status='done').
    """
    from sqlalchemy import select
    from ..models import Article, ScrapeStatus, SummaryStatus

    repo = _get_article_repo()

    with repo.session_scope() as session:
        query = (
            select(Article)
            .where(Article.summary_status == SummaryStatus.DONE)
            .where(Article.scrape_status == ScrapeStatus.DONE)
        )

        if branch_id:
            query = query.where(Article.branch_id == branch_id)

        query = query.order_by(Article.summarized_at.desc()).offset(offset).limit(limit)
        result = session.execute(query)
        articles = list(result.scalars().all())

    # Filter by relevance score in Python (JSONB query is complex)
    output = []
    for a in articles:
        summary = a.summary_json or {}
        # Support both new schema (spil_score) and old schema (spil_relevance.score)
        score = summary.get("spil_score", None)
        if score is None:
            score = summary.get("spil_relevance", {}).get("score", 0)
        if score >= min_score:
            output.append({
                "id": a.id,
                "title": a.title,
                "url": a.url,
                "branch_id": a.branch_id,
                "source_id": a.source_id,
                "published_at": a.published_at.isoformat() if a.published_at else None,
                "summarized_at": a.summarized_at.isoformat() if a.summarized_at else None,
                "summary_json": summary,
                "summary_model": a.summary_model,
                "spil_score": score,
                "related_sources": getattr(a, 'related_sources', None),
            })

    return {"count": len(output), "articles": output}


@router.get("/summaries/branches")
def get_branch_summaries(
    branch_id: Optional[str] = Query(None, description="Filter by branch"),
    limit: int = Query(10, ge=1, le=50),
):
    """Get branch-level weekly summaries."""
    repo = _get_summary_repo()

    if branch_id:
        summaries = repo.get_branch_summaries(branch_id, limit=limit)
    else:
        # Get latest for all branches
        from sqlalchemy import select
        from ..models import BranchSummary, SummaryStatus
        with repo.session_scope() as session:
            result = session.execute(
                select(BranchSummary)
                .where(BranchSummary.status == SummaryStatus.DONE)
                .order_by(BranchSummary.period_end.desc())
                .limit(limit)
            )
            summaries = list(result.scalars().all())

    return {
        "count": len(summaries),
        "summaries": [
            {
                "id": s.id,
                "branch_id": s.branch_id,
                "period_start": s.period_start.isoformat() if s.period_start else None,
                "period_end": s.period_end.isoformat() if s.period_end else None,
                "article_count": s.article_count,
                "summary_json": s.summary_json,
                "summary_model": s.summary_model,
                "summarized_at": s.summarized_at.isoformat() if s.summarized_at else None,
            }
            for s in summaries
        ],
    }


@router.get("/summaries/global")
def get_global_summaries(
    limit: int = Query(10, ge=1, le=50),
):
    """Get global weekly summaries."""
    repo = _get_summary_repo()
    summaries = repo.get_global_summaries(limit=limit)

    return {
        "count": len(summaries),
        "summaries": [
            {
                "id": s.id,
                "period_start": s.period_start.isoformat() if s.period_start else None,
                "period_end": s.period_end.isoformat() if s.period_end else None,
                "article_count": s.article_count,
                "branch_count": s.branch_count,
                "summary_json": s.summary_json,
                "summary_model": s.summary_model,
                "summarized_at": s.summarized_at.isoformat() if s.summarized_at else None,
            }
            for s in summaries
        ],
    }


@router.get("/summaries/opportunities")
def get_opportunities(
    branch_id: Optional[str] = Query(None),
    min_confidence: float = Query(0.5, ge=0.0, le=1.0),
    limit: int = Query(50, ge=1, le=200),
):
    """
    Extract opportunity signals from article summaries.
    Useful for finding business leads for SPIL.
    """
    from sqlalchemy import select
    from ..models import Article, SummaryStatus

    repo = _get_article_repo()

    with repo.session_scope() as session:
        query = (
            select(Article)
            .where(Article.summary_status == SummaryStatus.DONE)
            .where(Article.summary_json.isnot(None))
        )
        if branch_id:
            query = query.where(Article.branch_id == branch_id)
        query = query.order_by(Article.summarized_at.desc()).limit(limit * 2)

        result = session.execute(query)
        articles = list(result.scalars().all())

    opportunities = []
    for a in articles:
        summary = a.summary_json or {}
        signals = summary.get("opportunity_signals", [])
        for signal in signals:
            if signal.get("confidence", 0) >= min_confidence:
                # Support both new schema (spil_score) and old schema (spil_relevance.score)
                s_score = summary.get("spil_score", None)
                if s_score is None:
                    s_score = summary.get("spil_relevance", {}).get("score", 0)
                opportunities.append({
                    "article_id": a.id,
                    "article_title": a.title,
                    "article_url": a.url,
                    "branch_id": a.branch_id,
                    "signal": signal,
                    "spil_score": s_score,
                })

    # Sort by confidence descending
    opportunities.sort(key=lambda x: x["signal"].get("confidence", 0), reverse=True)

    return {
        "count": len(opportunities[:limit]),
        "opportunities": opportunities[:limit],
    }
