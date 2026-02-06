"""
Scraper package - Discovery, extraction, classification, and pipeline modules.
"""
from .guards import RAMGuard, RAMStatus, check_ram
from .fetcher import HTTPFetcher, FetcherConfig, FetchResult, ContentType, create_fetcher_from_config
from .list_parser import HTMLListParser, RSSParser, ListPageParser, RSSItem, ListParseResult
from .url_utils import URLExtractor, URLExtractorConfig, URLNormalizer, ExtractedURL, deduplicate_urls
from .discovery import DiscoveryEngine, DiscoveryResult, DiscoveryStats, discover_source
from .article_parser import ArticleParser, ArticleData, ArticleSelectors, DateParser, create_parser_from_config
from .content_cleaner import ContentCleaner, CleanerConfig, create_cleaner_from_config
from .js_renderer import JSRenderer, PlaywrightRenderer, RenderResult, render_with_js, check_playwright_available
from .classifier import ArticleClassifier, ClassificationResult, create_classifier_from_config, classify_article
from .extraction import ExtractionEngine, ExtractedArticle, ExtractionResult, ExtractionStats, extract_articles
from .metrics import SourceMetrics, RunMetrics, ScrapeTimer, generate_run_id
from .pipeline import ScrapingPipeline, PipelineConfig, create_pipeline, run_scraping

__all__ = [
    # Guards
    "RAMGuard",
    "RAMStatus", 
    "check_ram",
    # Fetcher
    "HTTPFetcher",
    "FetcherConfig",
    "FetchResult",
    "ContentType",
    "create_fetcher_from_config",
    # Parsers
    "HTMLListParser",
    "RSSParser",
    "ListPageParser",
    "RSSItem",
    "ListParseResult",
    # URL Utils
    "URLExtractor",
    "URLExtractorConfig",
    "URLNormalizer",
    "ExtractedURL",
    "deduplicate_urls",
    # Discovery
    "DiscoveryEngine",
    "DiscoveryResult",
    "DiscoveryStats",
    "discover_source",
    # Article Parser
    "ArticleParser",
    "ArticleData",
    "ArticleSelectors",
    "DateParser",
    "create_parser_from_config",
    # Content Cleaner
    "ContentCleaner",
    "CleanerConfig",
    "create_cleaner_from_config",
    # JS Renderer
    "JSRenderer",
    "PlaywrightRenderer",
    "RenderResult",
    "render_with_js",
    "check_playwright_available",
    # Classifier
    "ArticleClassifier",
    "ClassificationResult",
    "create_classifier_from_config",
    "classify_article",
    # Extraction
    "ExtractionEngine",
    "ExtractedArticle",
    "ExtractionResult",
    "ExtractionStats",
    "extract_articles",
    # Metrics
    "SourceMetrics",
    "RunMetrics",
    "ScrapeTimer",
    "generate_run_id",
    # Pipeline
    "ScrapingPipeline",
    "PipelineConfig",
    "create_pipeline",
    "run_scraping",
]
