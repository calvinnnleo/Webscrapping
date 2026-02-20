"""
Scrape metrics and logging utilities.
"""
from __future__ import annotations

import logging
import time
import uuid
from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional

logger = logging.getLogger(__name__)


@dataclass
class SourceMetrics:
    """Metrics for a single source scrape."""
    source_id: str
    source_name: str
    branch_id: str
    
    # Timing
    started_at: datetime = field(default_factory=datetime.utcnow)
    finished_at: Optional[datetime] = None
    duration_seconds: float = 0.0
    
    # Discovery
    urls_discovered: int = 0
    urls_new: int = 0
    urls_duplicate: int = 0
    pages_fetched: int = 0
    
    # Extraction
    articles_attempted: int = 0
    articles_successful: int = 0
    articles_failed: int = 0
    articles_invalid: int = 0
    
    # Methods
    used_static: int = 0
    used_js_fallback: int = 0
    
    # Storage
    saved_to_db: int = 0
    skipped_duplicate: int = 0
    
    # Errors
    errors: List[str] = field(default_factory=list)
    
    def finish(self) -> None:
        """Mark metrics as finished."""
        self.finished_at = datetime.utcnow()
        self.duration_seconds = (self.finished_at - self.started_at).total_seconds()
    
    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "source_id": self.source_id,
            "source_name": self.source_name,
            "branch_id": self.branch_id,
            "started_at": self.started_at.isoformat(),
            "finished_at": self.finished_at.isoformat() if self.finished_at else None,
            "duration_seconds": self.duration_seconds,
            "discovery": {
                "urls_discovered": self.urls_discovered,
                "urls_new": self.urls_new,
                "urls_duplicate": self.urls_duplicate,
                "pages_fetched": self.pages_fetched,
            },
            "extraction": {
                "articles_attempted": self.articles_attempted,
                "articles_successful": self.articles_successful,
                "articles_failed": self.articles_failed,
                "articles_invalid": self.articles_invalid,
            },
            "methods": {
                "static": self.used_static,
                "js_fallback": self.used_js_fallback,
            },
            "storage": {
                "saved": self.saved_to_db,
                "skipped": self.skipped_duplicate,
            },
            "error_count": len(self.errors),
        }
    
    def log_summary(self) -> None:
        """Log a summary of the metrics."""
        logger.info(
            f"Source: {self.source_name} ({self.source_id})\n"
            f"  Duration: {self.duration_seconds:.1f}s\n"
            f"  Discovery: {self.urls_discovered} found, {self.urls_new} new, {self.urls_duplicate} duplicate\n"
            f"  Extraction: {self.articles_successful}/{self.articles_attempted} successful "
            f"({self.articles_failed} failed, {self.articles_invalid} invalid)\n"
            f"  Methods: {self.used_static} static, {self.used_js_fallback} JS fallback\n"
            f"  Storage: {self.saved_to_db} saved, {self.skipped_duplicate} skipped\n"
            f"  Errors: {len(self.errors)}"
        )


@dataclass
class RunMetrics:
    """Metrics for an entire scrape run (multiple sources)."""
    run_id: str = field(default_factory=lambda: str(uuid.uuid4())[:8])
    
    # Timing
    started_at: datetime = field(default_factory=datetime.utcnow)
    finished_at: Optional[datetime] = None
    duration_seconds: float = 0.0
    
    # Aggregates
    sources_processed: int = 0
    sources_successful: int = 0
    sources_failed: int = 0
    
    total_urls_discovered: int = 0
    total_articles_saved: int = 0
    total_articles_failed: int = 0
    
    # Per-source metrics
    source_metrics: Dict[str, SourceMetrics] = field(default_factory=dict)
    
    # Global errors
    errors: List[str] = field(default_factory=list)
    
    def add_source_metrics(self, metrics: SourceMetrics) -> None:
        """Add metrics for a source."""
        self.source_metrics[metrics.source_id] = metrics
        self.sources_processed += 1
        
        if metrics.errors:
            self.sources_failed += 1
        else:
            self.sources_successful += 1
        
        self.total_urls_discovered += metrics.urls_discovered
        self.total_articles_saved += metrics.saved_to_db
        self.total_articles_failed += metrics.articles_failed
    
    def finish(self) -> None:
        """Mark run as finished."""
        self.finished_at = datetime.utcnow()
        self.duration_seconds = (self.finished_at - self.started_at).total_seconds()
    
    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "run_id": self.run_id,
            "started_at": self.started_at.isoformat(),
            "finished_at": self.finished_at.isoformat() if self.finished_at else None,
            "duration_seconds": self.duration_seconds,
            "summary": {
                "sources_processed": self.sources_processed,
                "sources_successful": self.sources_successful,
                "sources_failed": self.sources_failed,
                "total_urls_discovered": self.total_urls_discovered,
                "total_articles_saved": self.total_articles_saved,
                "total_articles_failed": self.total_articles_failed,
            },
            "sources": {
                sid: m.to_dict() for sid, m in self.source_metrics.items()
            },
            "error_count": len(self.errors),
        }
    
    def log_summary(self) -> None:
        """Log a summary of the run."""
        logger.info("=" * 60)
        logger.info(f"SCRAPE RUN COMPLETE: {self.run_id}")
        logger.info("=" * 60)
        logger.info(f"Duration: {self.duration_seconds:.1f}s")
        logger.info(
            f"Sources: {self.sources_processed} processed "
            f"({self.sources_successful} ok, {self.sources_failed} failed)"
        )
        logger.info(f"URLs discovered: {self.total_urls_discovered}")
        logger.info(f"Articles saved: {self.total_articles_saved}")
        logger.info(f"Articles failed: {self.total_articles_failed}")
        logger.info(f"Total errors: {len(self.errors)}")
        logger.info("=" * 60)
        
        # Log per-source summaries
        for source_id, metrics in self.source_metrics.items():
            metrics.log_summary()


class ScrapeTimer:
    """Context manager for timing operations."""
    
    def __init__(self, name: str = "operation"):
        self.name = name
        self.start_time: float = 0
        self.elapsed: float = 0
    
    def __enter__(self) -> "ScrapeTimer":
        self.start_time = time.time()
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.elapsed = time.time() - self.start_time
        logger.debug(f"{self.name}: {self.elapsed:.2f}s")


def generate_run_id() -> str:
    """Generate a unique run ID."""
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    unique = str(uuid.uuid4())[:6]
    return f"run_{timestamp}_{unique}"


def setup_logging(
    level: int = logging.INFO,
    log_file: Optional[str] = None,
    format_string: Optional[str] = None,
) -> None:
    """
    Setup logging configuration.
    
    Args:
        level: Logging level
        log_file: Optional file to write logs to
        format_string: Optional custom format string
    """
    if format_string is None:
        format_string = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    
    handlers: List[logging.Handler] = [logging.StreamHandler()]
    
    if log_file:
        handlers.append(logging.FileHandler(log_file))
    
    logging.basicConfig(
        level=level,
        format=format_string,
        handlers=handlers,
    )
    
    # Reduce noise from libraries
    logging.getLogger("urllib3").setLevel(logging.WARNING)
    logging.getLogger("requests").setLevel(logging.WARNING)
    logging.getLogger("playwright").setLevel(logging.WARNING)
