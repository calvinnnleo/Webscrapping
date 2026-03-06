"""
Database models for the scraping application.
"""

from __future__ import annotations

import enum
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Float,
    UniqueConstraint,
    create_engine,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    mapped_column,
    relationship,
    sessionmaker,
)


def _enum_values(enum_cls):
    """Helper: return enum values (lowercase) for SQLAlchemy Enum mapping."""
    return [e.value for e in enum_cls]


class Base(DeclarativeBase):
    """Base class for all models."""

    pass


class ScrapeStatus(enum.Enum):
    """Status of article scraping."""

    PENDING = "pending"
    DONE = "done"
    FAILED = "failed"


class SummaryStatus(enum.Enum):
    """Status of LLM summarization."""

    PENDING = "pending"
    PROCESSING = "processing"
    DONE = "done"
    FAILED = "failed"
    SKIPPED = "skipped"
    SKIPPED_IRRELEVANT = "skipped_irrelevant"
    SKIPPED_CLUSTERED = "skipped_clustered"


class FailureReason(enum.Enum):
    """Reason for scrape failure."""

    FETCH_ERROR = "fetch_error"
    BLOCKED = "blocked"
    TIMEOUT = "timeout"
    SELECTOR_MISS = "selector_miss"
    EMPTY_CONTENT = "empty_content"
    VALIDATION_FAILED = "validation_failed"
    JS_REQUIRED = "js_required"
    UNKNOWN = "unknown"


class FetchMethod(enum.Enum):
    """Method used to fetch article."""

    STATIC = "static"
    JS_FALLBACK = "js_fallback"


class Branch(Base):
    """Branch/region model."""

    __tablename__ = "branches"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    articles: Mapped[list["Article"]] = relationship("Article", back_populates="branch")

    def __repr__(self) -> str:
        return f"<Branch(id={self.id}, name={self.name})>"


class Source(Base):
    """News source model."""

    __tablename__ = "sources"

    id: Mapped[str] = mapped_column(String(100), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    base_url: Mapped[str] = mapped_column(String(500), nullable=False)
    branch_id: Mapped[str] = mapped_column(
        String(50), ForeignKey("branches.id"), nullable=False
    )
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relationships
    articles: Mapped[list["Article"]] = relationship("Article", back_populates="source")

    def __repr__(self) -> str:
        return f"<Source(id={self.id}, name={self.name})>"


class Article(Base):
    """Scraped article model."""

    __tablename__ = "articles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # URL (unique - stores canonical if available, otherwise original)
    url: Mapped[str] = mapped_column(
        String(2000), nullable=False, unique=True, index=True
    )

    # Source info
    source_id: Mapped[str] = mapped_column(
        String(100), ForeignKey("sources.id"), nullable=False
    )
    branch_id: Mapped[str] = mapped_column(
        String(50), ForeignKey("branches.id"), nullable=False
    )

    # Content
    title: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    content_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    clean_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    author: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(2000), nullable=True)

    # Dates
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    scraped_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Stats
    word_count: Mapped[int] = mapped_column(Integer, default=0)
    char_count: Mapped[int] = mapped_column(Integer, default=0)

    # Extraction metadata
    fetch_method: Mapped[FetchMethod] = mapped_column(
        Enum(FetchMethod, values_callable=_enum_values), default=FetchMethod.STATIC
    )
    extraction_method: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    parse_version: Mapped[str] = mapped_column(String(20), default="1.0")

    # Status
    scrape_status: Mapped[ScrapeStatus] = mapped_column(
        Enum(ScrapeStatus, values_callable=_enum_values), default=ScrapeStatus.PENDING
    )
    summary_status: Mapped[SummaryStatus] = mapped_column(
        Enum(SummaryStatus, values_callable=_enum_values), default=SummaryStatus.PENDING
    )
    failure_reason: Mapped[Optional[FailureReason]] = mapped_column(
        Enum(FailureReason, values_callable=_enum_values), nullable=True
    )
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Classification (keyword-based)
    tags: Mapped[Optional[list[str]]] = mapped_column(
        ARRAY(String(50)), nullable=True
    )  # Weather, Industry, Policy, Economy
    detected_location: Mapped[Optional[str]] = mapped_column(
        String(100), nullable=True
    )  # Balikpapan, Makassar, Medan
    classification_version: Mapped[str] = mapped_column(String(20), default="1.0")

    # LLM Summary (JSONB structured)
    # Format: {
    #   "one_liner": "...",
    #   "key_points": ["..."],
    #   "spil_relevance": { "score": 0.0, "reasons": ["..."] },
    #   "opportunity_signals": [{ "type": "...", "desc": "...", ... }],
    #   "entities": { "companies": ["..."], "locations": ["..."] },
    #   "tags": ["logistik", "pelabuhan", ...]
    # }
    summary_json: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    summary_model: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    summarized_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    
    # Clustering (Smart Merge)
    # stores links to duplicate articles that were merged into this one
    related_sources: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    
    # Analysis Results - Removed flat columns as they are now in summary_json
    # is_relevant, relevance_score, etc. are deprecated in favor of JSONB storage

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relationships
    source: Mapped["Source"] = relationship("Source", back_populates="articles")
    branch: Mapped["Branch"] = relationship("Branch", back_populates="articles")

    # Indexes for common queries
    __table_args__ = (
        Index("ix_articles_source_status", "source_id", "scrape_status"),
        Index("ix_articles_branch_status", "branch_id", "scrape_status"),
        Index("ix_articles_summary_status", "summary_status"),
        Index("ix_articles_published_at", "published_at"),
        Index("ix_articles_scraped_at", "scraped_at"),
        Index("ix_articles_detected_location", "detected_location"),
    )

    def __repr__(self) -> str:
        return f"<Article(id={self.id}, title={self.title[:30] if self.title else 'N/A'}...)>"


class ScrapeLog(Base):
    """Log of scraping runs and errors."""

    __tablename__ = "scrape_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Run info
    run_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    source_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    branch_id: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Stage: discovery, extraction, validation, storage
    stage: Mapped[str] = mapped_column(String(50), nullable=False)

    # Log level: INFO, WARNING, ERROR
    level: Mapped[str] = mapped_column(String(20), nullable=False)

    # Content
    message: Mapped[str] = mapped_column(Text, nullable=False)
    url: Mapped[Optional[str]] = mapped_column(String(2000), nullable=True)
    error_type: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    stack_trace: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Index for queries
    __table_args__ = (
        Index("ix_scrape_logs_run_source", "run_id", "source_id"),
        Index("ix_scrape_logs_level", "level"),
    )

    def __repr__(self) -> str:
        return (
            f"<ScrapeLog(run_id={self.run_id}, level={self.level}, stage={self.stage})>"
        )


class ScrapeRunStats(Base):
    """Statistics for each scraping run."""

    __tablename__ = "scrape_run_stats"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Run identification
    run_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    source_id: Mapped[str] = mapped_column(String(100), nullable=False)
    branch_id: Mapped[str] = mapped_column(String(50), nullable=False)

    # Discovery stats
    urls_discovered: Mapped[int] = mapped_column(Integer, default=0)
    urls_new: Mapped[int] = mapped_column(Integer, default=0)
    urls_duplicate: Mapped[int] = mapped_column(Integer, default=0)

    # Extraction stats
    articles_extracted: Mapped[int] = mapped_column(Integer, default=0)
    articles_valid: Mapped[int] = mapped_column(Integer, default=0)
    articles_invalid: Mapped[int] = mapped_column(Integer, default=0)
    articles_failed: Mapped[int] = mapped_column(Integer, default=0)

    # Method stats
    used_static: Mapped[int] = mapped_column(Integer, default=0)
    used_js_fallback: Mapped[int] = mapped_column(Integer, default=0)

    # Timing
    started_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    finished_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    duration_seconds: Mapped[Optional[float]] = mapped_column(Integer, nullable=True)

    # Status
    status: Mapped[str] = mapped_column(
        String(20), default="running"
    )  # running, completed, failed
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    def __repr__(self) -> str:
        return f"<ScrapeRunStats(run_id={self.run_id}, source_id={self.source_id})>"


class BranchSummary(Base):
    """Summary for a branch/region (weekly)."""

    __tablename__ = "branch_summaries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    branch_id: Mapped[str] = mapped_column(
        String(50), ForeignKey("branches.id"), nullable=False
    )

    # Time period (weekly)
    period_start: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    period_end: Mapped[datetime] = mapped_column(DateTime, nullable=False)

    # Summary content (JSONB structured)
    summary_json: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    summary_model: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Metadata
    article_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[SummaryStatus] = mapped_column(
        Enum(SummaryStatus, values_callable=_enum_values), default=SummaryStatus.PENDING
    )
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    summarized_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationship
    branch: Mapped["Branch"] = relationship("Branch")

    # Indexes
    __table_args__ = (
        Index(
            "ix_branch_summaries_branch_period",
            "branch_id",
            "period_start",
            "period_end",
        ),
        Index("ix_branch_summaries_status", "status"),
    )

    def __repr__(self) -> str:
        return f"<BranchSummary(id={self.id}, branch_id={self.branch_id}, period={self.period_start}-{self.period_end})>"


class GlobalSummary(Base):
    """Summary for all branches combined (weekly)."""

    __tablename__ = "global_summaries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Time period (weekly)
    period_start: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    period_end: Mapped[datetime] = mapped_column(DateTime, nullable=False)

    # Summary content (JSONB structured)
    summary_json: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    summary_model: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Metadata
    article_count: Mapped[int] = mapped_column(Integer, default=0)
    branch_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[SummaryStatus] = mapped_column(
        Enum(SummaryStatus, values_callable=_enum_values), default=SummaryStatus.PENDING
    )
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    summarized_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Indexes
    __table_args__ = (
        Index("ix_global_summaries_period", "period_start", "period_end"),
        Index("ix_global_summaries_status", "status"),
    )

    def __repr__(self) -> str:
        return f"<GlobalSummary(id={self.id}, period={self.period_start}-{self.period_end})>"


def get_engine(database_url: str):
    """Create database engine."""
    return create_engine(database_url, echo=False, pool_pre_ping=True)


def get_session_factory(engine):
    """Create session factory."""
    return sessionmaker(bind=engine, expire_on_commit=False)


def create_tables(engine):
    """Create all tables."""
    Base.metadata.create_all(engine)
