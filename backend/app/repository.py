"""
Repository for article storage and retrieval.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import List, Optional, Set
from contextlib import contextmanager

from sqlalchemy import select, func
from sqlalchemy.orm import Session
from sqlalchemy.dialects.postgresql import insert

from .models import (
    Article,
    Branch,
    BranchSummary,
    GlobalSummary,
    Source,
    ScrapeLog,
    ScrapeRunStats,
    ScrapeStatus,
    SummaryStatus,
    FailureReason,
    FetchMethod,
    get_engine,
    get_session_factory,
    create_tables,
)

logger = logging.getLogger(__name__)


class ArticleRepository:
    """
    Repository for article CRUD operations.

    Usage:
        repo = ArticleRepository(database_url)

        # Check existing URLs
        existing = repo.get_existing_urls(source_id)

        # Save articles
        repo.save_article(article)
    """

    PARSE_VERSION = "1.0"

    def __init__(self, database_url: str):
        """
        Args:
            database_url: Database connection string
        """
        self.engine = get_engine(database_url)
        self.SessionFactory = get_session_factory(self.engine)

    def init_db(self) -> None:
        """Initialize database tables."""
        create_tables(self.engine)
        logger.info("Database tables initialized")

    @contextmanager
    def session_scope(self):
        """Provide a transactional scope."""
        session = self.SessionFactory()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    # ==================== Branch Operations ====================

    def get_articles_needing_clean(self, limit: int = 500) -> List[Article]:
        """Get articles with content_text but no clean_text."""
        with self.session_scope() as session:
            query = (
                select(Article)
                .where(Article.scrape_status == ScrapeStatus.DONE)
                .where(Article.content_text.isnot(None))
                .where(
                    (Article.clean_text.is_(None)) | (Article.clean_text == "")
                )
                .order_by(Article.scraped_at.desc())
                .limit(limit)
            )
            result = session.execute(query)
            return list(result.scalars().all())

    def update_clean_text(self, article_id: int, clean_text: str) -> None:
        """Save cleaned text for an article."""
        with self.session_scope() as session:
            article = session.get(Article, article_id)
            if article:
                article.clean_text = clean_text
                article.updated_at = datetime.utcnow()

    def update_clean_text_bulk(self, updates: List[dict]) -> dict:
        """
        Bulk update clean_text for multiple articles.

        Args:
            updates: List of {"id": int, "clean_text": str}

        Returns:
            {"updated": int, "failed": int}
        """
        updated = 0
        failed = 0
        with self.session_scope() as session:
            for item in updates:
                try:
                    article = session.get(Article, item["id"])
                    if article:
                        article.clean_text = item["clean_text"]
                        article.updated_at = datetime.utcnow()
                        updated += 1
                    else:
                        failed += 1
                except Exception as e:
                    logger.error(f"Failed to update article {item.get('id')}: {e}")
                    failed += 1
        return {"updated": updated, "failed": failed}

    # ==================== Branch Operations (original) ====================

    def ensure_branch(self, branch_id: str, branch_name: str) -> Branch:
        """Ensure branch exists, create if not."""
        with self.session_scope() as session:
            branch = session.get(Branch, branch_id)
            if not branch:
                branch = Branch(id=branch_id, name=branch_name)
                session.add(branch)
                session.flush()
                logger.info(f"Created branch: {branch_id}")
            return branch

    # ==================== Source Operations ====================

    def ensure_source(
        self,
        source_id: str,
        name: str,
        base_url: str,
        branch_id: str,
        enabled: bool = True,
    ) -> Source:
        """Ensure source exists, create/update if needed."""
        with self.session_scope() as session:
            source = session.get(Source, source_id)
            if not source:
                source = Source(
                    id=source_id,
                    name=name,
                    base_url=base_url,
                    branch_id=branch_id,
                    enabled=enabled,
                )
                session.add(source)
                session.flush()
                logger.info(f"Created source: {source_id}")
            else:
                # Update existing
                source.name = name
                source.base_url = base_url
                source.enabled = enabled
            return source

    # ==================== URL Deduplication ====================

    def get_existing_urls(self, source_id: Optional[str] = None) -> Set[str]:
        """
        Get set of existing article URLs for deduplication.

        Args:
            source_id: Optional filter by source

        Returns:
            Set of normalized URLs (canonical or regular)
        """
        with self.session_scope() as session:
            query = select(Article.url)
            if source_id:
                query = query.where(Article.source_id == source_id)

            result = session.execute(query)
            return {row.url for row in result}

    def url_exists(self, url: str) -> bool:
        """Check if URL already exists in database."""
        with self.session_scope() as session:
            exists = session.execute(
                select(Article.id).where(Article.url == url).limit(1)
            ).first()
            return exists is not None

    # ==================== Article Operations ====================

    def save_article(
        self,
        url: str,
        source_id: str,
        branch_id: str,
        title: Optional[str] = None,
        content_text: Optional[str] = None,
        canonical_url: Optional[str] = None,
        author: Optional[str] = None,
        thumbnail_url: Optional[str] = None,
        published_at: Optional[datetime] = None,
        word_count: int = 0,
        char_count: int = 0,
        fetch_method: str = "static",
        extraction_method: Optional[str] = None,
        tags: Optional[List[str]] = None,
        detected_location: Optional[str] = None,
        is_valid: bool = True,
        errors: Optional[List[str]] = None,
    ) -> Optional[Article]:
        """
        Save or update an article.

        Args:
            url: Article URL
            source_id: Source identifier
            branch_id: Branch identifier
            tags: List of detected tags (Weather, Industry, Policy, Economy)
            detected_location: Detected location (Balikpapan, Makassar, Medan)
            ... other fields

        Returns:
            Saved Article object, or None if duplicate
        """
        # Use canonical URL if available, otherwise use original URL
        final_url = canonical_url if canonical_url else url

        # Skip if already exists
        if self.url_exists(final_url):
            logger.debug(f"Skipping duplicate URL: {final_url}")
            return None

        with self.session_scope() as session:
            # Determine status
            if is_valid and content_text:
                scrape_status = ScrapeStatus.DONE
                summary_status = SummaryStatus.PENDING
                failure_reason = None
                error_message = None
            else:
                scrape_status = ScrapeStatus.FAILED
                summary_status = SummaryStatus.SKIPPED
                failure_reason = self._determine_failure_reason(errors or [])
                error_message = "; ".join(errors) if errors else None

            article = Article(
                url=final_url,
                source_id=source_id,
                branch_id=branch_id,
                title=title,
                content_text=content_text,
                author=author,
                thumbnail_url=thumbnail_url,
                published_at=published_at,
                word_count=word_count,
                char_count=char_count,
                fetch_method=FetchMethod.JS_FALLBACK
                if fetch_method == "js_fallback"
                else FetchMethod.STATIC,
                extraction_method=extraction_method,
                tags=tags,
                detected_location=detected_location,
                parse_version=self.PARSE_VERSION,
                scrape_status=scrape_status,
                summary_status=summary_status,
                failure_reason=failure_reason,
                error_message=error_message,
                scraped_at=datetime.utcnow(),
            )

            session.add(article)
            session.flush()

            logger.debug(
                f"Saved article: {article.id} - {title[:50] if title else 'N/A'}"
            )
            return article

    def _determine_failure_reason(self, errors: List[str]) -> FailureReason:
        """Determine failure reason from error messages."""
        errors_lower = " ".join(errors).lower()

        if "timeout" in errors_lower:
            return FailureReason.TIMEOUT
        elif "blocked" in errors_lower or "403" in errors_lower:
            return FailureReason.BLOCKED
        elif "fetch" in errors_lower or "connection" in errors_lower:
            return FailureReason.FETCH_ERROR
        elif "selector" in errors_lower:
            return FailureReason.SELECTOR_MISS
        elif "empty" in errors_lower or "missing content" in errors_lower:
            return FailureReason.EMPTY_CONTENT
        elif "short" in errors_lower or "validation" in errors_lower:
            return FailureReason.VALIDATION_FAILED
        elif "javascript" in errors_lower or "js" in errors_lower:
            return FailureReason.JS_REQUIRED

        return FailureReason.UNKNOWN

    def save_articles_bulk(self, articles: List[dict]) -> dict:
        """
        Save multiple articles efficiently.

        Args:
            articles: List of article dicts with save_article params

        Returns:
            Dict with counts: saved, skipped, failed
        """
        saved = 0
        skipped = 0
        failed = 0

        for article_data in articles:
            try:
                result = self.save_article(**article_data)
                if result:
                    saved += 1
                else:
                    skipped += 1
            except Exception as e:
                logger.error(f"Failed to save article {article_data.get('url')}: {e}")
                failed += 1

        return {"saved": saved, "skipped": skipped, "failed": failed}

    def mark_article_failed(
        self,
        url: str,
        reason: FailureReason,
        error_message: str,
        source_id: str,
        branch_id: str,
    ) -> None:
        """Mark an article as failed."""
        with self.session_scope() as session:
            # Check if exists
            article = session.execute(
                select(Article).where(Article.url == url)
            ).scalar_one_or_none()

            if article:
                article.scrape_status = ScrapeStatus.FAILED
                article.failure_reason = reason
                article.error_message = error_message
            else:
                # Create failed record
                article = Article(
                    url=url,
                    source_id=source_id,
                    branch_id=branch_id,
                    scrape_status=ScrapeStatus.FAILED,
                    summary_status=SummaryStatus.SKIPPED,
                    failure_reason=reason,
                    error_message=error_message,
                    scraped_at=datetime.utcnow(),
                )
                session.add(article)

    # ==================== Query Operations ====================

    def get_pending_summary_articles(
        self,
        source_id: Optional[str] = None,
        branch_id: Optional[str] = None,
        limit: int = 100,
    ) -> List[Article]:
        """Get articles pending LLM summarization."""
        from sqlalchemy.orm import joinedload
        with self.session_scope() as session:
            query = (
                select(Article)
                .options(joinedload(Article.source))
                .where(Article.summary_status == SummaryStatus.PENDING)
                .where(Article.scrape_status == ScrapeStatus.DONE)
            )

            if source_id:
                query = query.where(Article.source_id == source_id)
            if branch_id:
                query = query.where(Article.branch_id == branch_id)

            query = query.order_by(Article.scraped_at.desc()).limit(limit)

            result = session.execute(query)
            return list(result.scalars().all())

    def update_article_summary(
        self,
        article_id: int,
        summary_json: dict,
        summary_model: str,
        status: SummaryStatus = SummaryStatus.DONE,
        error_message: Optional[str] = None,
    ) -> None:
        """Update an article with LLM summary results."""
        with self.session_scope() as session:
            article = session.get(Article, article_id)
            if article:
                article.summary_json = summary_json
                article.summary_model = summary_model
                article.summary_status = status
                article.error_message = error_message
                article.summarized_at = datetime.utcnow()

    def mark_article_summary_status(
        self,
        article_id: int,
        status: SummaryStatus,
        error_message: Optional[str] = None,
    ) -> None:
        """Update summary status of an article (e.g., processing, failed)."""
        with self.session_scope() as session:
            article = session.get(Article, article_id)
            if article:
                article.summary_status = status
                if error_message:
                    article.error_message = error_message

    def get_articles_for_period(
        self,
        branch_id: Optional[str] = None,
        period_start: Optional[datetime] = None,
        period_end: Optional[datetime] = None,
        summary_done_only: bool = True,
    ) -> List[Article]:
        """Get articles for a specific period, optionally filtered by branch."""
        with self.session_scope() as session:
            query = select(Article).where(Article.scrape_status == ScrapeStatus.DONE)

            if summary_done_only:
                query = query.where(Article.summary_status == SummaryStatus.DONE)
            if branch_id:
                query = query.where(Article.branch_id == branch_id)
            if period_start:
                query = query.where(Article.scraped_at >= period_start)
            if period_end:
                query = query.where(Article.scraped_at < period_end)

            query = query.order_by(Article.scraped_at.desc())
            result = session.execute(query)
            return list(result.scalars().all())

    def get_articles_by_branch(
        self,
        branch_id: str,
        limit: int = 100,
        offset: int = 0,
    ) -> List[Article]:
        """Get articles for a branch."""
        with self.session_scope() as session:
            query = (
                select(Article)
                .where(Article.branch_id == branch_id)
                .where(Article.scrape_status == ScrapeStatus.DONE)
                .order_by(Article.published_at.desc())
                .offset(offset)
                .limit(limit)
            )

            result = session.execute(query)
            return list(result.scalars().all())

    def get_statistics(self, source_id: Optional[str] = None) -> dict:
        """Get scraping statistics."""
        with self.session_scope() as session:
            base_query = select(Article)
            if source_id:
                base_query = base_query.where(Article.source_id == source_id)

            # Total count
            total = session.execute(
                select(func.count(Article.id)).select_from(base_query.subquery())
            ).scalar()

            # By status
            status_counts = {}
            for status in ScrapeStatus:
                count = session.execute(
                    select(func.count(Article.id)).where(
                        Article.scrape_status == status
                    )
                ).scalar()
                status_counts[status.value] = count

            # Summary status
            summary_counts = {}
            for status in SummaryStatus:
                count = session.execute(
                    select(func.count(Article.id)).where(
                        Article.summary_status == status
                    )
                ).scalar()
                summary_counts[status.value] = count

            return {
                "total": total,
                "scrape_status": status_counts,
                "summary_status": summary_counts,
            }


# ==================== Logging Repository ====================

class ScrapeLogRepository:
    """Repository for scrape logging."""

    def __init__(self, database_url: str):
        self.engine = get_engine(database_url)
        self.SessionFactory = get_session_factory(self.engine)

    @contextmanager
    def session_scope(self):
        """Provide a transactional scope."""
        session = self.SessionFactory()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    def log(
        self,
        run_id: str,
        stage: str,
        level: str,
        message: str,
        source_id: Optional[str] = None,
        branch_id: Optional[str] = None,
        url: Optional[str] = None,
        error_type: Optional[str] = None,
        stack_trace: Optional[str] = None,
    ) -> None:
        """Log a scrape event."""
        with self.session_scope() as session:
            log_entry = ScrapeLog(
                run_id=run_id,
                source_id=source_id,
                branch_id=branch_id,
                stage=stage,
                level=level,
                message=message,
                url=url,
                error_type=error_type,
                stack_trace=stack_trace,
            )
            session.add(log_entry)

    def log_info(self, run_id: str, stage: str, message: str, **kwargs) -> None:
        """Log info level."""
        self.log(run_id, stage, "INFO", message, **kwargs)

    def log_warning(self, run_id: str, stage: str, message: str, **kwargs) -> None:
        """Log warning level."""
        self.log(run_id, stage, "WARNING", message, **kwargs)

    def log_error(self, run_id: str, stage: str, message: str, **kwargs) -> None:
        """Log error level."""
        self.log(run_id, stage, "ERROR", message, **kwargs)

    def get_logs_for_run(self, run_id: str) -> List[ScrapeLog]:
        """Get all logs for a run."""
        with self.session_scope() as session:
            result = session.execute(
                select(ScrapeLog)
                .where(ScrapeLog.run_id == run_id)
                .order_by(ScrapeLog.created_at)
            )
            return list(result.scalars().all())



# ==================== Stats Repository ====================


class StatsRepository:
    """Repository for scrape run statistics."""

    def __init__(self, database_url: str):
        self.engine = get_engine(database_url)
        self.SessionFactory = get_session_factory(self.engine)

    @contextmanager
    def session_scope(self):
        """Provide a transactional scope."""
        session = self.SessionFactory()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    def create_run(
        self,
        run_id: str,
        source_id: str,
        branch_id: str,
    ) -> ScrapeRunStats:
        """Create a new run stats record."""
        with self.session_scope() as session:
            stats = ScrapeRunStats(
                run_id=run_id,
                source_id=source_id,
                branch_id=branch_id,
                started_at=datetime.utcnow(),
                status="running",
            )
            session.add(stats)
            session.flush()
            return stats

    def update_discovery_stats(
        self,
        run_id: str,
        urls_discovered: int,
        urls_new: int,
        urls_duplicate: int,
    ) -> None:
        """Update discovery stats."""
        with self.session_scope() as session:
            stats = session.execute(
                select(ScrapeRunStats).where(ScrapeRunStats.run_id == run_id)
            ).scalar_one_or_none()

            if stats:
                stats.urls_discovered = urls_discovered
                stats.urls_new = urls_new
                stats.urls_duplicate = urls_duplicate

    def update_extraction_stats(
        self,
        run_id: str,
        articles_extracted: int,
        articles_valid: int,
        articles_invalid: int,
        articles_failed: int,
        used_static: int,
        used_js_fallback: int,
    ) -> None:
        """Update extraction stats."""
        with self.session_scope() as session:
            stats = session.execute(
                select(ScrapeRunStats).where(ScrapeRunStats.run_id == run_id)
            ).scalar_one_or_none()

            if stats:
                stats.articles_extracted = articles_extracted
                stats.articles_valid = articles_valid
                stats.articles_invalid = articles_invalid
                stats.articles_failed = articles_failed
                stats.used_static = used_static
                stats.used_js_fallback = used_js_fallback

    def finish_run(
        self,
        run_id: str,
        status: str = "completed",
        error_message: Optional[str] = None,
    ) -> None:
        """Mark run as finished."""
        with self.session_scope() as session:
            stats = session.execute(
                select(ScrapeRunStats).where(ScrapeRunStats.run_id == run_id)
            ).scalar_one_or_none()

            if stats:
                stats.finished_at = datetime.utcnow()
                stats.status = status
                stats.error_message = error_message
                if stats.started_at:
                    stats.duration_seconds = (
                        stats.finished_at - stats.started_at
                    ).total_seconds()

    def get_run_stats(self, run_id: str) -> Optional[ScrapeRunStats]:
        """Get stats for a run."""
        with self.session_scope() as session:
            return session.execute(
                select(ScrapeRunStats).where(ScrapeRunStats.run_id == run_id)
            ).scalar_one_or_none()

    def get_recent_runs(self, limit: int = 10) -> List[ScrapeRunStats]:
        """Get recent run stats."""
        with self.session_scope() as session:
            result = session.execute(
                select(ScrapeRunStats)
                .order_by(ScrapeRunStats.started_at.desc())
                .limit(limit)
            )
            return list(result.scalars().all())


# ==================== Summary Repository ====================


class SummaryRepository:
    """Repository for branch and global summary operations."""

    def __init__(self, database_url: str):
        self.engine = get_engine(database_url)
        self.SessionFactory = get_session_factory(self.engine)

    @contextmanager
    def session_scope(self):
        """Provide a transactional scope."""
        session = self.SessionFactory()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    # ==================== Branch Summary Operations ====================

    def create_branch_summary(
        self,
        branch_id: str,
        period_start: datetime,
        period_end: datetime,
    ) -> BranchSummary:
        """Create a new branch summary record."""
        with self.session_scope() as session:
            # Count articles in this period
            article_count = (
                session.execute(
                    select(func.count(Article.id))
                    .where(Article.branch_id == branch_id)
                    .where(Article.scrape_status == ScrapeStatus.DONE)
                    .where(Article.published_at >= period_start)
                    .where(Article.published_at < period_end)
                ).scalar()
                or 0
            )

            summary = BranchSummary(
                branch_id=branch_id,
                period_start=period_start,
                period_end=period_end,
                article_count=article_count,
                status=SummaryStatus.PENDING,
            )
            session.add(summary)
            session.flush()
            logger.info(
                f"Created branch summary: {branch_id} for {period_start} - {period_end}"
            )
            return summary

    def get_pending_branch_summaries(self, limit: int = 10) -> List[BranchSummary]:
        """Get branch summaries pending processing."""
        with self.session_scope() as session:
            result = session.execute(
                select(BranchSummary)
                .where(BranchSummary.status == SummaryStatus.PENDING)
                .order_by(BranchSummary.created_at)
                .limit(limit)
            )
            return list(result.scalars().all())

    def update_branch_summary(
        self,
        summary_id: int,
        summary_json: dict,
        summary_model: str,
        status: SummaryStatus = SummaryStatus.DONE,
        error_message: Optional[str] = None,
    ) -> None:
        """Update a branch summary with results."""
        with self.session_scope() as session:
            branch_summary = session.get(BranchSummary, summary_id)
            if branch_summary:
                branch_summary.summary_json = summary_json
                branch_summary.summary_model = summary_model
                branch_summary.status = status
                branch_summary.error_message = error_message
                branch_summary.summarized_at = datetime.utcnow()

    def get_branch_summaries(
        self,
        branch_id: str,
        limit: int = 10,
    ) -> List[BranchSummary]:
        """Get summaries for a branch."""
        with self.session_scope() as session:
            result = session.execute(
                select(BranchSummary)
                .where(BranchSummary.branch_id == branch_id)
                .where(BranchSummary.status == SummaryStatus.DONE)
                .order_by(BranchSummary.period_end.desc())
                .limit(limit)
            )
            return list(result.scalars().all())

    def get_latest_branch_summary(self, branch_id: str) -> Optional[BranchSummary]:
        """Get the latest summary for a branch."""
        with self.session_scope() as session:
            result = session.execute(
                select(BranchSummary)
                .where(BranchSummary.branch_id == branch_id)
                .where(BranchSummary.status == SummaryStatus.DONE)
                .order_by(BranchSummary.period_end.desc())
                .limit(1)
            )
            return result.scalar_one_or_none()

    # ==================== Global Summary Operations ====================

    def create_global_summary(
        self,
        period_start: datetime,
        period_end: datetime,
    ) -> GlobalSummary:
        """Create a new global summary record."""
        with self.session_scope() as session:
            # Count articles in this period
            article_count = (
                session.execute(
                    select(func.count(Article.id))
                    .where(Article.scrape_status == ScrapeStatus.DONE)
                    .where(Article.published_at >= period_start)
                    .where(Article.published_at < period_end)
                ).scalar()
                or 0
            )

            # Count branches with articles
            branch_count = (
                session.execute(
                    select(func.count(func.distinct(Article.branch_id)))
                    .where(Article.scrape_status == ScrapeStatus.DONE)
                    .where(Article.published_at >= period_start)
                    .where(Article.published_at < period_end)
                ).scalar()
                or 0
            )

            summary = GlobalSummary(
                period_start=period_start,
                period_end=period_end,
                article_count=article_count,
                branch_count=branch_count,
                status=SummaryStatus.PENDING,
            )
            session.add(summary)
            session.flush()
            logger.info(f"Created global summary for {period_start} - {period_end}")
            return summary

    def get_pending_global_summaries(self, limit: int = 10) -> List[GlobalSummary]:
        """Get global summaries pending processing."""
        with self.session_scope() as session:
            result = session.execute(
                select(GlobalSummary)
                .where(GlobalSummary.status == SummaryStatus.PENDING)
                .order_by(GlobalSummary.created_at)
                .limit(limit)
            )
            return list(result.scalars().all())

    def update_global_summary(
        self,
        summary_id: int,
        summary_json: dict,
        summary_model: str,
        status: SummaryStatus = SummaryStatus.DONE,
        error_message: Optional[str] = None,
    ) -> None:
        """Update a global summary with results."""
        with self.session_scope() as session:
            global_summary = session.get(GlobalSummary, summary_id)
            if global_summary:
                global_summary.summary_json = summary_json
                global_summary.summary_model = summary_model
                global_summary.status = status
                global_summary.error_message = error_message
                global_summary.summarized_at = datetime.utcnow()

    def get_global_summaries(self, limit: int = 10) -> List[GlobalSummary]:
        """Get recent global summaries."""
        with self.session_scope() as session:
            result = session.execute(
                select(GlobalSummary)
                .where(GlobalSummary.status == SummaryStatus.DONE)
                .order_by(GlobalSummary.period_end.desc())
                .limit(limit)
            )
            return list(result.scalars().all())

    def get_latest_global_summary(self) -> Optional[GlobalSummary]:
        """Get the latest global summary."""
        with self.session_scope() as session:
            result = session.execute(
                select(GlobalSummary)
                .where(GlobalSummary.status == SummaryStatus.DONE)
                .order_by(GlobalSummary.period_end.desc())
                .limit(1)
            )
            return result.scalar_one_or_none()

    # ==================== Helper Methods ====================

    def get_articles_for_branch_summary(
        self,
        branch_id: str,
        period_start: datetime,
        period_end: datetime,
    ) -> List[Article]:
        """Get articles for branch summary generation."""
        with self.session_scope() as session:
            result = session.execute(
                select(Article)
                .where(Article.branch_id == branch_id)
                .where(Article.scrape_status == ScrapeStatus.DONE)
                .where(Article.summary_status == SummaryStatus.DONE)
                .where(Article.published_at >= period_start)
                .where(Article.published_at < period_end)
                .order_by(Article.published_at.desc())
            )
            return list(result.scalars().all())

    def get_articles_for_global_summary(
        self,
        period_start: datetime,
        period_end: datetime,
    ) -> List[Article]:
        """Get articles for global summary generation."""
        with self.session_scope() as session:
            result = session.execute(
                select(Article)
                .where(Article.scrape_status == ScrapeStatus.DONE)
                .where(Article.summary_status == SummaryStatus.DONE)
                .where(Article.published_at >= period_start)
                .where(Article.published_at < period_end)
                .order_by(Article.published_at.desc())
            )
            return list(result.scalars().all())
