"""
Pydantic schemas for API request/response.
"""

from __future__ import annotations

from datetime import datetime, date
from typing import List, Optional
from pydantic import BaseModel, Field


# ==================== Article Schemas ====================

class ArticleBase(BaseModel):
    """Base article schema."""
    title: Optional[str] = None
    url: str
    source_id: str
    branch_id: str


class ArticleResponse(BaseModel):
    """Article response schema."""
    id: int
    url: str
    title: Optional[str] = None
    content_text: Optional[str] = None
    summary: Optional[str] = None
    summary_json: Optional[dict] = None
    author: Optional[str] = None
    thumbnail_url: Optional[str] = None
    published_at: Optional[datetime] = None
    scraped_at: datetime
    word_count: int
    tags: Optional[List[str]] = None
    detected_location: Optional[str] = None
    source_id: str
    branch_id: str
    scrape_status: str
    summary_status: str
    related_sources: Optional[dict] = None
    summarized_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ArticleListResponse(BaseModel):
    """Paginated article list response."""
    items: List[ArticleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ArticleSummaryRequest(BaseModel):
    """Request to summarize an article."""
    model: str = Field(default="gemini", description="LLM model: gemini or grok")


class ArticleSummaryResponse(BaseModel):
    """Summary response."""
    article_id: int
    summary: str
    tokens_used: dict
    model: str


# ==================== Branch Schemas ====================

class BranchResponse(BaseModel):
    """Branch response schema."""
    id: str
    name: str
    created_at: datetime
    article_count: int = 0

    class Config:
        from_attributes = True


class BranchListResponse(BaseModel):
    """List of branches."""
    items: List[BranchResponse]
    total: int


# ==================== Source Schemas ====================

class SourceResponse(BaseModel):
    """Source response schema."""
    id: str
    name: str
    base_url: str
    branch_id: str
    enabled: bool
    article_count: int = 0

    class Config:
        from_attributes = True


# ==================== Log Schemas ====================

class ScrapeLogResponse(BaseModel):
    """Scrape log entry response."""
    id: int
    run_id: str
    source_id: Optional[str] = None
    branch_id: Optional[str] = None
    stage: str
    level: str
    message: str
    url: Optional[str] = None
    error_type: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class RunStatsResponse(BaseModel):
    """Run statistics response."""
    id: int
    run_id: str
    source_id: str
    branch_id: str
    urls_discovered: int
    urls_new: int
    articles_extracted: int
    articles_valid: int
    articles_failed: int
    used_static: int
    used_js_fallback: int
    started_at: datetime
    finished_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    status: str

    class Config:
        from_attributes = True


# ==================== Weather Schemas ====================

class WeatherResponse(BaseModel):
    """Weather data response."""
    branch_id: str
    city: str
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    weather_code: Optional[int] = None
    weather_desc: Optional[str] = None
    wind_speed: Optional[float] = None
    wind_direction: Optional[str] = None
    forecast_date: Optional[datetime] = None
    local_datetime: Optional[str] = None
    visibility: Optional[str] = None
    scraped_at: datetime


# ==================== Statistics Schemas ====================

class StatsResponse(BaseModel):
    """Overall statistics response."""
    total_articles: int
    scrape_status: dict
    summary_status: dict
    articles_by_branch: dict
    articles_by_tag: dict


# ==================== Scrape Trigger Schemas ====================

class ScrapeRequest(BaseModel):
    """Request to trigger scraping."""
    branch_id: Optional[str] = None
    source_id: Optional[str] = None


class ScrapeResponse(BaseModel):
    """Scrape trigger response."""
    run_id: str
    status: str
    message: str


# ==================== Token Usage Schemas ====================

class TokenUsageResponse(BaseModel):
    """Token usage for LLM."""
    article_id: int
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    model_name: str
    created_at: datetime
