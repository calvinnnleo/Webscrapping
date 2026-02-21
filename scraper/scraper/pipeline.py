"""
Pipeline orchestrator - coordinates the entire scraping workflow.
"""

from __future__ import annotations

import logging
import sys
import traceback
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Set

# Add parent path for config imports
sys.path.insert(0, str(Path(__file__).parent.parent))
# Add workspace root so 'backend.app.repository' is importable
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from config_schema import SourceConfig
from config_loader import load_sources_config
from resolver import ConfigResolver

from .discovery import DiscoveryResult, discover_source
from .extraction import ExtractionResult, extract_articles
from .guards import RAMGuard
from .metrics import RunMetrics, SourceMetrics, ScrapeTimer, generate_run_id

logger = logging.getLogger(__name__)


@dataclass
class PipelineConfig:
    """Configuration for the scraping pipeline."""

    # Database
    database_url: str

    # RAM thresholds
    ram_warning_threshold: float = 70.0
    ram_critical_threshold: float = 85.0

    # Fallback settings
    use_js_fallback: bool = True
    max_js_fallback_per_source: int = 10  # Limit JS fallback to avoid slowdown

    # Retry settings
    max_retries: int = 2
    retry_backoff_base: float = 2.0  # Exponential backoff

    # Limits
    max_articles_per_source: Optional[int] = None  # Override source config

    # Validation
    min_content_words: int = 80

    # Features
    save_failed_articles: bool = True
    log_to_database: bool = True


class ScrapingPipeline:
    """
    Main orchestrator for the scraping workflow.

    Coordinates:
    1. Discovery - Find article URLs
    2. Extraction - Scrape article content
    3. Validation - Validate and normalize
    4. Storage - Save to database

    Usage:
        config = PipelineConfig(database_url="postgresql://...")
        pipeline = ScrapingPipeline(config)

        # Run for specific source
        result = pipeline.run_source("prokal_balikpapan")

        # Run for all enabled sources
        result = pipeline.run_all()
    """
<<<<<<< HEAD
 
=======

>>>>>>> origin/calvin
    def __init__(
        self,
        config: PipelineConfig,
        sources_config_path: Optional[str] = None,
    ):
        """
        Args:
            config: Pipeline configuration
            sources_config_path: Path to sources.yaml
        """
        self.config = config
        self.ram_guard = RAMGuard(
            warning_threshold=config.ram_warning_threshold,
            critical_threshold=config.ram_critical_threshold,
        )

        # Load sources config
        self.resolver: Optional[ConfigResolver] = None
        if sources_config_path:
            cfg = load_sources_config(sources_config_path)
            self.resolver = ConfigResolver(cfg)

        # Import repository (lazy to avoid circular imports)
        self._repo = None
        self._log_repo = None
        self._stats_repo = None

    @property
    def repo(self):
        """Lazy-load article repository."""
        if self._repo is None:
            from backend.app.repository import ArticleRepository

            self._repo = ArticleRepository(self.config.database_url)
        return self._repo

    @property
    def log_repo(self):
        """Lazy-load log repository."""
        if self._log_repo is None:
            from backend.app.repository import ScrapeLogRepository

            self._log_repo = ScrapeLogRepository(self.config.database_url)
        return self._log_repo

    @property
    def stats_repo(self):
        """Lazy-load stats repository."""
        if self._stats_repo is None:
            from backend.app.repository import StatsRepository

            self._stats_repo = StatsRepository(self.config.database_url)
        return self._stats_repo

    def init_database(self) -> None:
        """Initialize database tables."""
        self.repo.init_db()
        logger.info("Database initialized")

    def run_all(
        self,
        branch_id: Optional[str] = None,
        enabled_only: bool = True,
    ) -> RunMetrics:
        """
        Run scraping for all (or filtered) sources.

        Args:
            branch_id: Optional filter by branch
            enabled_only: Only process enabled sources

        Returns:
            RunMetrics with aggregated statistics
        """
        if not self.resolver:
            raise ValueError("Sources config not loaded")

        run_metrics = RunMetrics(run_id=generate_run_id())

        # Get sources to process
        if branch_id:
            sources = self.resolver.sources_by_branch(branch_id, enabled_only)
        else:
            sources = self.resolver.list_sources(enabled_only)

        logger.info(
            f"Starting scrape run {run_metrics.run_id} for {len(sources)} sources"
        )

        for source in sources:
            # RAM check before each source
            if not self.ram_guard.can_proceed():
                logger.error("RAM critical, stopping run")
                run_metrics.errors.append("RAM critical - run stopped early")
                break

            try:
                source_metrics = self.run_source(source, run_metrics.run_id)
                run_metrics.add_source_metrics(source_metrics)
            except Exception as e:
                logger.error(f"Error processing source {source.id}: {e}")
                run_metrics.errors.append(f"Source {source.id}: {e}")
                run_metrics.sources_failed += 1

        run_metrics.finish()
        run_metrics.log_summary()

        return run_metrics
<<<<<<< HEAD
    
=======
>>>>>>> origin/calvin

    def run_source(
        self,
        source: SourceConfig | str,
        run_id: Optional[str] = None,
    ) -> SourceMetrics:
        """
        Run scraping for a single source.

        Args:
            source: SourceConfig or source_id string
            run_id: Optional run ID for logging

        Returns:
            SourceMetrics for this source
        """
        # Resolve source if string
        resolved_source: SourceConfig
        if isinstance(source, str):
            if not self.resolver:
                raise ValueError("Sources config not loaded")
            resolved = self.resolver.get_source(source)
            if not resolved:
                raise ValueError(f"Source not found: {source}")
            resolved_source = resolved
        else:
            resolved_source = source

        run_id = run_id or generate_run_id()
        metrics = SourceMetrics(
            source_id=resolved_source.id,
            source_name=resolved_source.name,
            branch_id=resolved_source.branch_id,
        )

        logger.info(
            f"[{run_id}] Starting source: {resolved_source.name} ({resolved_source.id})"
        )

        try:
            # Ensure branch and source exist in DB
            self._ensure_source_in_db(resolved_source)

            # Get existing URLs for dedup
            existing_urls = self.repo.get_existing_urls(resolved_source.id)
            logger.info(f"[{run_id}] Found {len(existing_urls)} existing URLs in DB")

            # Phase 1: Discovery
            with ScrapeTimer("discovery"):
                discovery_result = self._run_discovery(
                    resolved_source, existing_urls, metrics
                )

            if not discovery_result.candidate_urls:
                logger.info(f"[{run_id}] No new URLs found, skipping extraction")
                metrics.finish()
                return metrics

            # Phase 2: Extraction
            with ScrapeTimer("extraction"):
                extraction_result = self._run_extraction(
                    resolved_source, discovery_result, metrics
                )

            # Phase 3: Validation & Storage
            with ScrapeTimer("storage"):
                self._save_articles(resolved_source, extraction_result, metrics, run_id)

        except Exception as e:
            logger.error(f"[{run_id}] Source {resolved_source.id} failed: {e}")
            logger.debug(traceback.format_exc())
            metrics.errors.append(str(e))

            if self.config.log_to_database:
                try:
                    self.log_repo.log_error(
                        run_id=run_id,
                        stage="pipeline",
                        message=str(e),
                        source_id=resolved_source.id,
                        stack_trace=traceback.format_exc(),
                    )
                except Exception:
                    pass

        metrics.finish()
        metrics.log_summary()

        return metrics

    def _ensure_source_in_db(self, source: SourceConfig) -> None:
        """Ensure source and branch exist in database."""
        # Get branch info from resolver if available
        branch_name = source.branch_id
        if self.resolver:
            branch = self.resolver.get_branch(source.branch_id)
            if branch:
                branch_name = branch.name

        self.repo.ensure_branch(source.branch_id, branch_name)
        self.repo.ensure_source(
            source_id=source.id,
            name=source.name,
            base_url=source.base_url,
            branch_id=source.branch_id,
            enabled=source.enabled,
        )

    def _run_discovery(
        self,
        source: SourceConfig,
        existing_urls: Set[str],
        metrics: SourceMetrics,
    ) -> DiscoveryResult:
        """Run discovery phase."""
        result = discover_source(
            source=source,
            existing_urls=existing_urls,
            ram_warning_threshold=self.config.ram_warning_threshold,
            ram_critical_threshold=self.config.ram_critical_threshold,
        )

        # Update metrics
        metrics.urls_discovered = result.stats.total_links_found
        metrics.urls_new = len(result.candidate_urls)
        metrics.urls_duplicate = result.stats.total_links_found - len(
            result.candidate_urls
        )
        metrics.pages_fetched = result.stats.pages_fetched

        if result.stats.errors:
            metrics.errors.extend(result.stats.errors)

        logger.info(
            f"Discovery: {metrics.urls_discovered} found, "
            f"{metrics.urls_new} new, {metrics.urls_duplicate} duplicate"
        )

        return result

    def _run_extraction(
        self,
        source: SourceConfig,
        discovery_result: DiscoveryResult,
        metrics: SourceMetrics,
    ) -> ExtractionResult:
        """Run extraction phase."""
        result = extract_articles(
            source=source,
            candidate_urls=discovery_result.candidate_urls,
            ram_warning_threshold=self.config.ram_warning_threshold,
            ram_critical_threshold=self.config.ram_critical_threshold,
            use_js_fallback=self.config.use_js_fallback,
        )

        # Update metrics
        metrics.articles_attempted = len(discovery_result.candidate_urls)
        metrics.articles_successful = result.stats.successful
        metrics.articles_failed = result.stats.failed
        metrics.articles_invalid = result.stats.invalid_content
        metrics.used_js_fallback = result.stats.used_js_fallback
        metrics.used_static = metrics.articles_attempted - metrics.used_js_fallback

        if result.stats.errors:
            metrics.errors.extend(result.stats.errors)

        logger.info(
            f"Extraction: {metrics.articles_successful}/{metrics.articles_attempted} successful, "
            f"{metrics.articles_failed} failed, {metrics.articles_invalid} invalid"
        )

        return result

    def _save_articles(
        self,
        source: SourceConfig,
        extraction_result: ExtractionResult,
        metrics: SourceMetrics,
        run_id: str,
    ) -> None:
        """Save extracted articles to database."""
        saved = 0
        skipped = 0
        skipped_no_branch = 0

        # Allowed tags - article must have at least one to be saved
        allowed_tags = {"Weather", "Industry", "Policy", "Economy"}

        # Get branch keywords for content filtering
        branch_keywords = []
        if self.resolver and source.validation.require_branch_mention:
            branch_keywords = self.resolver.get_branch_keywords(source.branch_id)

        for article in extraction_result.articles:
            try:
                # Branch content filter - check if title/content mentions branch
                if branch_keywords:
                    combined_text = (
                        f"{article.title or ''} {article.content_text}".lower()
                    )
                    if not any(kw in combined_text for kw in branch_keywords):
                        logger.debug(
                            f"Skipping: doesn't mention branch region ({source.branch_id}): {article.url}"
                        )
                        skipped_no_branch += 1
                        continue

                # Skip articles that don't have any relevant tag
                article_tags = set(article.tags) if article.tags else set()
                relevant_tags = article_tags & allowed_tags  # intersection
                if not relevant_tags:
                    logger.debug(
                        f"Skipping article with no relevant tags: {article.url}"
                    )
                    skipped += 1
                    continue

                # Skip invalid articles unless configured to save them
                if not article.is_valid and not self.config.save_failed_articles:
                    skipped += 1
                    continue

                result = self.repo.save_article(
                    url=article.url,
                    source_id=source.id,
                    branch_id=source.branch_id,
                    title=article.title,
                    content_text=article.content_text if article.is_valid else None,
                    canonical_url=article.canonical_url,  # Repository uses this to determine final URL
                    author=article.author,
                    thumbnail_url=article.thumbnail_url,
                    published_at=article.published_at,
                    word_count=article.word_count,
                    char_count=article.char_count,
                    fetch_method=article.extraction_method,
                    extraction_method=article.content_extraction_method,
                    tags=article.tags if article.tags else None,
                    detected_location=article.detected_location,
                    is_valid=article.is_valid,
                    errors=article.errors,
                )

                if result:
                    saved += 1
                else:
                    skipped += 1

            except Exception as e:
                logger.error(f"Failed to save article {article.url}: {e}")
                metrics.errors.append(f"Save failed: {article.url}")

        metrics.saved_to_db = saved
        metrics.skipped_duplicate = skipped

        logger.info(
            f"Storage: {saved} saved, {skipped} skipped, {skipped_no_branch} filtered (no branch mention)"
        )


def create_pipeline(
    database_url: str,
    sources_config_path: str,
    **kwargs,
) -> ScrapingPipeline:
    """
    Convenience function to create a pipeline.

    Args:
        database_url: Database connection string
        sources_config_path: Path to sources.yaml
        **kwargs: Additional PipelineConfig options

    Returns:
        Configured ScrapingPipeline
    """
    config = PipelineConfig(database_url=database_url, **kwargs)
    return ScrapingPipeline(config, sources_config_path)


def run_scraping(
    database_url: str,
    sources_config_path: str,
    source_id: Optional[str] = None,
    branch_id: Optional[str] = None,
    **kwargs,
) -> RunMetrics:
    """
    One-shot function to run scraping.

    Args:
        database_url: Database connection string
        sources_config_path: Path to sources.yaml
        source_id: Optional specific source to run
        branch_id: Optional filter by branch
        **kwargs: Additional PipelineConfig options

    Returns:
        RunMetrics with results
    """
    pipeline = create_pipeline(database_url, sources_config_path, **kwargs)
    pipeline.init_database()

    if source_id:
        metrics = pipeline.run_source(source_id)
        # Wrap in RunMetrics for consistent return type
        run = RunMetrics()
        run.add_source_metrics(metrics)
        run.finish()
        return run
    else:
        return pipeline.run_all(branch_id=branch_id)
