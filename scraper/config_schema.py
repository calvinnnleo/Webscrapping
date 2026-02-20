from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field, model_validator
import re


EntryPointType = Literal["html", "rss"]
FetchEngine = Literal["static", "js"]


class Branch(BaseModel):
    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    keywords: List[str] = Field(
        default_factory=list
    )  # Keywords to detect branch in title/content


class EntryPoint(BaseModel):
    url: str = Field(min_length=5)
    type: EntryPointType


class FetchConfig(BaseModel):
    engine: FetchEngine = "static"
    fallback_to_js: bool = False
    timeout_sec: int = Field(default=15, ge=3, le=120)
    retries: int = Field(default=2, ge=0, le=5)
    rate_limit_ms: int = Field(default=1000, ge=0, le=30_000)
    headers: Dict[str, str] = Field(default_factory=dict)


class HtmlExtractLinks(BaseModel):
    selector: str = Field(min_length=1)
    url_regex_allow: Optional[str] = None
    url_regex_deny: Optional[str] = None

    @model_validator(mode="after")
    def validate_regex(self):
        for pattern in [self.url_regex_allow, self.url_regex_deny]:
            if pattern:
                re.compile(pattern)  # will raise re.error if invalid
        return self


class ListHtmlConfig(BaseModel):
    extract_links: HtmlExtractLinks


class ListRssConfig(BaseModel):
    # minimal mapping: field_name -> xml tag name
    fields: Dict[str, str] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_fields(self):
        # url is required for RSS list extraction
        if "url" not in self.fields:
            raise ValueError("list.rss.fields must contain key 'url'")
        return self


class ListConfig(BaseModel):
    html: Optional[ListHtmlConfig] = None
    rss: Optional[ListRssConfig] = None

    @model_validator(mode="after")
    def validate_at_least_one(self):
        if not self.html and not self.rss:
            raise ValueError("list must define at least one of: html, rss")
        return self


class ArticleSelectors(BaseModel):
    canonical: List[str] = Field(default_factory=list)
    title: List[str] = Field(default_factory=list)
    published_at: List[str] = Field(default_factory=list)
    thumbnail: List[str] = Field(default_factory=list)
    author: List[str] = Field(default_factory=list)
    content: List[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_minimum(self):
        if not self.title:
            raise ValueError("article.selectors.title must not be empty")
        if not self.content:
            raise ValueError("article.selectors.content must not be empty")
        return self


class ArticleConfig(BaseModel):
    selectors: ArticleSelectors


class CleaningConfig(BaseModel):
    remove_selectors: List[str] = Field(default_factory=list)
    stop_phrases: List[str] = Field(default_factory=list)
    normalize_whitespace: bool = True


class ValidationConfig(BaseModel):
    min_words: int = Field(default=80, ge=0, le=10_000)
    require_branch_mention: bool = (
        True  # If True, article must mention branch region in title/content
    )


class ClassificationConfig(BaseModel):
    """Keyword-based classification settings."""

    enabled: bool = True
    # Custom keywords to add to defaults (merged, not replaced)
    extra_tag_keywords: Dict[str, List[str]] = Field(default_factory=dict)
    extra_location_keywords: Dict[str, List[str]] = Field(default_factory=dict)
    # Minimum keyword matches to assign a tag
    min_keyword_matches: int = Field(default=1, ge=1, le=10)


class PaginationConfig(BaseModel):
    """Pagination rules for list pages."""

    enabled: bool = False
    next_selector: Optional[str] = None  # CSS selector for "Next" link
    page_param: Optional[str] = None  # query param e.g. "page", "p"
    url_pattern: Optional[str] = (
        None  # URL pattern with {page} placeholder, e.g. "https://example.com/news/{page}"
    )
    max_pages: int = Field(default=3, ge=1, le=50)
    stop_if_no_new_links: bool = True  # stop if page yields 0 new URLs


class LimitsConfig(BaseModel):
    max_articles_per_run: int = Field(default=50, ge=1, le=2000)


class SourceConfig(BaseModel):
    id: str = Field(min_length=1)
    branch_id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    base_url: str = Field(min_length=5)
    enabled: bool = True

    entry_points: List[EntryPoint] = Field(min_length=1)
    fetch: FetchConfig = Field(default_factory=FetchConfig)
    list: ListConfig
    article: ArticleConfig
    cleaning: CleaningConfig = Field(default_factory=CleaningConfig)
    validation: ValidationConfig = Field(default_factory=ValidationConfig)
    classification: ClassificationConfig = Field(default_factory=ClassificationConfig)
    pagination: PaginationConfig = Field(default_factory=PaginationConfig)
    limits: LimitsConfig = Field(default_factory=LimitsConfig)

    @model_validator(mode="after")
    def validate_entry_points_match_list(self):
        types = {ep.type for ep in self.entry_points}
        # If entry_points contain rss but list.rss is missing -> invalid
        if "rss" in types and not self.list.rss:
            raise ValueError(
                f"source {self.id}: has RSS entry_point but list.rss not configured"
            )
        if "html" in types and not self.list.html:
            raise ValueError(
                f"source {self.id}: has HTML entry_point but list.html not configured"
            )
        return self


class SourcesRootConfig(BaseModel):
    branches: List[Branch] = Field(default_factory=list)
    sources: List[SourceConfig] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_references_and_uniques(self):
        branch_ids = {b.id for b in self.branches}
        if len(branch_ids) != len(self.branches):
            raise ValueError("branches contain duplicate id")

        source_ids = [s.id for s in self.sources]
        if len(set(source_ids)) != len(source_ids):
            raise ValueError("sources contain duplicate id")

        for s in self.sources:
            if s.branch_id not in branch_ids:
                raise ValueError(
                    f"source {s.id}: branch_id '{s.branch_id}' not found in branches"
                )
        return self
