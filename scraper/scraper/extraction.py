"""
Extraction module - orchestrates article content extraction.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime
from typing import List, Optional

from .article_parser import ArticleParser, create_parser_from_config
from .classifier import ArticleClassifier, create_classifier_from_config
from .content_cleaner import ContentCleaner, create_cleaner_from_config
from .fetcher import ContentType, HTTPFetcher, FetchResult, create_fetcher_from_config
from .guards import RAMGuard
from .js_renderer import JSRenderer, RenderResult, check_playwright_available
from .url_utils import ExtractedURL

# Import config schema types
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))
from config_schema import SourceConfig

logger = logging.getLogger(__name__)


@dataclass
class ExtractedArticle:
    """
    Final extracted article ready for storage.
    """
    # Core fields
    url: str
    canonical_url: Optional[str] = None
    title: Optional[str] = None
    published_at: Optional[datetime] = None
    content_text: str = ""
    
    # Source info
    source_id: str = ""
    source_name: str = ""
    branch_id: str = ""
    
    # Optional metadata
    author: Optional[str] = None
    thumbnail_url: Optional[str] = None
    
    # Classification (keyword-based)
    tags: List[str] = field(default_factory=list)  # Weather, Industry, Policy, Economy
    detected_location: Optional[str] = None  # Balikpapan, Makassar, Medan
    classification_confidence: float = 0.0
    
    # Stats
    word_count: int = 0
    char_count: int = 0
    
    # Extraction info
    extraction_method: str = ""  # "static", "js_fallback"
    content_extraction_method: str = ""  # "selector", "article_tag", "heuristic"
    
    # Validation
    is_valid: bool = False
    needs_review: bool = False
    errors: List[str] = field(default_factory=list)
    
    # Timestamps
    scraped_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class ExtractionStats:
    """Statistics for extraction run."""
    source_id: str
    total_urls: int = 0
    successful: int = 0
    failed: int = 0
    skipped_ram: int = 0
    used_js_fallback: int = 0
    invalid_content: int = 0
    errors: List[str] = field(default_factory=list)


@dataclass
class ExtractionResult:
    """Result of extraction phase."""
    success: bool
    articles: List[ExtractedArticle]
    stats: ExtractionStats
    error: Optional[str] = None


class ExtractionEngine:
    """
    Orchestrates article content extraction.
    
    Usage:
        engine = ExtractionEngine()
        result = engine.extract(source, candidate_urls)
        
        for article in result.articles:
            if article.is_valid:
                save_to_db(article)
    """
    
    def __init__(
        self,
        ram_guard: Optional[RAMGuard] = None,
        use_js_fallback: bool = True,
        js_renderer: Optional[JSRenderer] = None,
    ):
        """
        Args:
            ram_guard: RAM guard for memory safety
            use_js_fallback: Whether to use JS rendering as fallback
            js_renderer: Optional pre-configured JS renderer
        """
        self.ram_guard = ram_guard or RAMGuard()
        self.use_js_fallback = use_js_fallback and check_playwright_available()
        self._js_renderer = js_renderer
        self._owns_js_renderer = False
    
    def extract(
        self,
        source: SourceConfig,
        candidate_urls: List[ExtractedURL],
    ) -> ExtractionResult:
        """
        Extract articles from candidate URLs.
        
        Args:
            source: Source configuration
            candidate_urls: URLs to extract
            
        Returns:
            ExtractionResult with extracted articles
        """
        stats = ExtractionStats(
            source_id=source.id,
            total_urls=len(candidate_urls),
        )
        articles: List[ExtractedArticle] = []
        
        # Create fetcher and parser from config
        fetcher = create_fetcher_from_config(source.fetch)
        parser = create_parser_from_config(source.article, source.validation)
        cleaner = create_cleaner_from_config(source.cleaning)
        
        # Create classifier if enabled
        classifier = None
        if source.classification.enabled:
            classifier = create_classifier_from_config(
                tag_keywords=source.classification.extra_tag_keywords or None,
                location_keywords=source.classification.extra_location_keywords or None,
                min_keyword_matches=source.classification.min_keyword_matches,
            )
        
        # Check if we should use JS fallback
        should_use_js = self.use_js_fallback and source.fetch.fallback_to_js
        
        try:
            for idx, url_info in enumerate(candidate_urls):
                # RAM check before each article
                if not self.ram_guard.can_proceed(log_status=(idx % 10 == 0)):
                    logger.warning(f"RAM high, stopping extraction at {idx}/{len(candidate_urls)}")
                    stats.skipped_ram = len(candidate_urls) - idx
                    break
                
                # Extract single article
                article = self._extract_single(
                    url=url_info.normalized_url,
                    source=source,
                    fetcher=fetcher,
                    parser=parser,
                    cleaner=cleaner,
                    classifier=classifier,
                    use_js_fallback=should_use_js,
                    stats=stats,
                )
                
                if article:
                    articles.append(article)
                    if article.is_valid:
                        stats.successful += 1
                    else:
                        stats.invalid_content += 1
                else:
                    stats.failed += 1
                
                # Log progress
                if (idx + 1) % 10 == 0:
                    logger.info(
                        f"Extraction progress: {idx + 1}/{len(candidate_urls)} "
                        f"(success: {stats.successful}, failed: {stats.failed})"
                    )
            
            return ExtractionResult(
                success=True,
                articles=articles,
                stats=stats,
            )
            
        except Exception as e:
            logger.error(f"Extraction error: {e}")
            stats.errors.append(str(e))
            return ExtractionResult(
                success=False,
                articles=articles,
                stats=stats,
                error=str(e),
            )
        
        finally:
            fetcher.close()
            self._cleanup_js_renderer()
    
    def _extract_single(
        self,
        url: str,
        source: SourceConfig,
        fetcher: HTTPFetcher,
        parser: ArticleParser,
        cleaner: ContentCleaner,        classifier: Optional[ArticleClassifier],        use_js_fallback: bool,
        stats: ExtractionStats,
    ) -> Optional[ExtractedArticle]:
        """Extract a single article."""
        
        # Step 1: Fetch with static requests
        fetch_result = fetcher.fetch(url)
        extraction_method = "static"
        
        if not fetch_result.success:
            logger.debug(f"Static fetch failed for {url}: {fetch_result.error}")
            
            # Try JS fallback
            if use_js_fallback:
                render_result = self._render_with_js(url)
                if render_result.success:
                    fetch_result = FetchResult(
                        url=url,
                        success=True,
                        status_code=200,
                        content=render_result.content,
                        content_type=ContentType.HTML,
                        final_url=render_result.final_url,
                    )
                    extraction_method = "js_fallback"
                    stats.used_js_fallback += 1
            
            if not fetch_result.success:
                stats.errors.append(f"Fetch failed: {url}")
                return None
        
        # Step 2: Check if content needs JS fallback
        if fetch_result.success and use_js_fallback:
            if self._needs_js_fallback(fetch_result.content or ""):
                render_result = self._render_with_js(url)
                if render_result.success:
                    fetch_result = FetchResult(
                        url=url,
                        success=True,
                        status_code=200,
                        content=render_result.content,
                        content_type=ContentType.HTML,
                        final_url=render_result.final_url,
                    )
                    extraction_method = "js_fallback"
                    stats.used_js_fallback += 1
        
        html_content = fetch_result.content
        if not html_content:
            stats.errors.append(f"Empty content: {url}")
            return None
        
        # Step 3: Parse article
        article_data = parser.parse(html_content, url)
        
        # Step 4: Clean content
        if article_data.content_text:
            article_data.content_text = cleaner.clean_text(article_data.content_text)
            # Recalculate stats after cleaning
            article_data.word_count = len(article_data.content_text.split())
            article_data.char_count = len(article_data.content_text)
        
        # Step 5: Revalidate after cleaning
        if article_data.word_count < parser.min_content_words:
            article_data.is_valid = False
            if "Content too short" not in str(article_data.validation_errors):
                article_data.validation_errors.append(
                    f"Content too short after cleaning: {article_data.word_count} words"
                )
        
        # Step 6: Classification (tag & location detection)
        tags: List[str] = []
        detected_location: Optional[str] = None
        classification_confidence: float = 0.0
        
        if classifier:
            classification = classifier.classify(
                title=article_data.title,
                content=article_data.content_text,
                url=url,
            )
            tags = classification.tags
            detected_location = classification.detected_location
            classification_confidence = classification.confidence
        
        # Step 7: Build final article
        return ExtractedArticle(
            url=url,
            canonical_url=article_data.canonical_url or fetch_result.final_url,
            title=article_data.title,
            published_at=article_data.published_at,
            content_text=article_data.content_text,
            source_id=source.id,
            source_name=source.name,
            branch_id=source.branch_id,
            author=article_data.author,
            thumbnail_url=article_data.thumbnail_url,
            tags=tags,
            detected_location=detected_location,
            classification_confidence=classification_confidence,
            word_count=article_data.word_count,
            char_count=article_data.char_count,
            extraction_method=extraction_method,
            content_extraction_method=article_data.extraction_method,
            is_valid=article_data.is_valid,
            needs_review=not article_data.is_valid and article_data.word_count > 20,
            errors=article_data.validation_errors,
        )
    
    def _needs_js_fallback(self, html: str) -> bool:
        """
        Check if HTML content appears to need JS rendering.
        
        Indicators:
        - Very short content
        - Placeholder text
        - React/Angular/Vue app markers
        - "Please enable JavaScript" messages
        """
        if not html or len(html) < 500:
            return True
        
        html_lower = html.lower()
        
        # Check for JS framework markers without content
        js_indicators = [
            '<div id="root"></div>',
            '<div id="app"></div>',
            'id="__next"',
            'please enable javascript',
            'javascript is required',
            'loading...',
            'noscript',
        ]
        
        indicator_count = sum(1 for ind in js_indicators if ind in html_lower)
        
        # Check for very few paragraphs
        paragraph_count = html_lower.count('<p')
        
        # Likely needs JS if:
        # - Multiple JS indicators and few paragraphs
        # - Or explicit "enable javascript" message
        if 'please enable javascript' in html_lower or 'javascript is required' in html_lower:
            return True
        
        if indicator_count >= 2 and paragraph_count < 3:
            return True
        
        return False
    
    def _render_with_js(self, url: str) -> RenderResult:
        """Render URL with JS renderer."""
        try:
            # Lazy init JS renderer
            if self._js_renderer is None:
                self._js_renderer = JSRenderer()
                self._js_renderer.start()
                self._owns_js_renderer = True
            
            return self._js_renderer.render(url)
            
        except Exception as e:
            logger.error(f"JS render error for {url}: {e}")
            return RenderResult(success=False, error=str(e))
    
    def _cleanup_js_renderer(self) -> None:
        """Cleanup JS renderer if we own it."""
        if self._owns_js_renderer and self._js_renderer:
            try:
                self._js_renderer.stop()
            except Exception as e:
                logger.debug(f"Error stopping JS renderer: {e}")
            self._js_renderer = None
            self._owns_js_renderer = False


def extract_articles(
    source: SourceConfig,
    candidate_urls: List[ExtractedURL],
    ram_warning_threshold: float = 70.0,
    ram_critical_threshold: float = 85.0,
    use_js_fallback: bool = True,
) -> ExtractionResult:
    """
    Convenience function to extract articles from URLs.
    
    Args:
        source: Source configuration
        candidate_urls: URLs to extract
        ram_warning_threshold: RAM % for warning
        ram_critical_threshold: RAM % to stop
        use_js_fallback: Whether to use JS rendering fallback
        
    Returns:
        ExtractionResult with extracted articles
    """
    guard = RAMGuard(
        warning_threshold=ram_warning_threshold,
        critical_threshold=ram_critical_threshold,
    )
    
    engine = ExtractionEngine(
        ram_guard=guard,
        use_js_fallback=use_js_fallback,
    )
    
    return engine.extract(source, candidate_urls)
