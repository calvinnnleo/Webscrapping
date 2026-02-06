"""
Discovery module - orchestrates list page scraping to find article URLs.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Callable, List, Optional, Set
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

from .fetcher import ContentType, HTTPFetcher, create_fetcher_from_config
from .guards import RAMGuard
from .list_parser import ListPageParser, RSSItem
from .url_utils import ExtractedURL, URLExtractor, URLExtractorConfig, deduplicate_urls

# Import config schema types (adjust path as needed)
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))
from config_schema import SourceConfig, EntryPoint

logger = logging.getLogger(__name__)


@dataclass
class DiscoveryStats:
    """Statistics for a discovery run."""
    source_id: str
    entry_points_processed: int = 0
    pages_fetched: int = 0
    total_links_found: int = 0
    unique_urls: int = 0
    new_urls: int = 0  # After DB dedup
    skipped_ram: bool = False
    errors: List[str] = field(default_factory=list)


@dataclass
class DiscoveryResult:
    """Result of discovery phase for a source."""
    success: bool
    candidate_urls: List[ExtractedURL]
    stats: DiscoveryStats
    error: Optional[str] = None


class DiscoveryEngine:
    """
    Orchestrates the discovery phase: fetching list pages and extracting article URLs.
    
    Usage:
        from config_loader import load_sources_config
        from resolver import ConfigResolver
        
        cfg = load_sources_config("sources.yaml")
        resolver = ConfigResolver(cfg)
        source = resolver.get_source("prokal_balikpapan")
        
        engine = DiscoveryEngine()
        result = engine.discover(source)
        
        for url in result.candidate_urls:
            print(url.normalized_url)
    """
    
    def __init__(
        self,
        ram_guard: Optional[RAMGuard] = None,
        db_url_checker: Optional[Callable[[str], bool]] = None,
    ):
        """
        Args:
            ram_guard: Optional RAM guard for memory safety
            db_url_checker: Optional callback to check if URL exists in DB
                           Returns True if URL already exists (should skip)
        """
        self.ram_guard = ram_guard or RAMGuard()
        self.db_url_checker = db_url_checker
        self.parser = ListPageParser()
    
    def discover(
        self,
        source: SourceConfig,
        existing_urls: Optional[Set[str]] = None,
    ) -> DiscoveryResult:
        """
        Execute discovery phase for a source.
        
        Args:
            source: Source configuration
            existing_urls: Set of URLs already in database (for dedup)
            
        Returns:
            DiscoveryResult with candidate article URLs
        """
        stats = DiscoveryStats(source_id=source.id)
        
        # RAM guard check
        if not self.ram_guard.can_proceed():
            stats.skipped_ram = True
            return DiscoveryResult(
                success=False,
                candidate_urls=[],
                stats=stats,
                error="RAM usage too high, skipping source",
            )
        
        # Create fetcher from config
        fetcher = create_fetcher_from_config(source.fetch)
        
        # Collect all URLs from all entry points
        all_urls: List[ExtractedURL] = []
        
        try:
            for entry_point in source.entry_points:
                # Check RAM before each entry point
                if not self.ram_guard.can_proceed(log_status=False):
                    stats.skipped_ram = True
                    logger.warning(f"RAM high, stopping discovery for {source.id}")
                    break
                
                urls = self._process_entry_point(
                    entry_point=entry_point,
                    source=source,
                    fetcher=fetcher,
                    stats=stats,
                )
                all_urls.extend(urls)
                stats.entry_points_processed += 1
            
            # Global dedup
            unique_urls = deduplicate_urls(all_urls, existing_urls)
            stats.unique_urls = len(unique_urls)
            
            # DB dedup if checker provided
            if self.db_url_checker:
                final_urls = []
                for url in unique_urls:
                    if not self.db_url_checker(url.normalized_url):
                        final_urls.append(url)
                stats.new_urls = len(final_urls)
            else:
                final_urls = unique_urls
                stats.new_urls = len(unique_urls)
            
            # Apply limit
            max_articles = source.limits.max_articles_per_run
            if len(final_urls) > max_articles:
                final_urls = final_urls[:max_articles]
                logger.info(f"Limited to {max_articles} articles for {source.id}")
            
            return DiscoveryResult(
                success=True,
                candidate_urls=final_urls,
                stats=stats,
            )
            
        except Exception as e:
            logger.error(f"Discovery error for {source.id}: {e}")
            stats.errors.append(str(e))
            return DiscoveryResult(
                success=False,
                candidate_urls=[],
                stats=stats,
                error=str(e),
            )
        
        finally:
            fetcher.close()
    
    def _process_entry_point(
        self,
        entry_point: EntryPoint,
        source: SourceConfig,
        fetcher: HTTPFetcher,
        stats: DiscoveryStats,
    ) -> List[ExtractedURL]:
        """Process a single entry point (HTML or RSS)."""
        
        if entry_point.type == "rss":
            return self._process_rss_entry_point(
                entry_point=entry_point,
                source=source,
                fetcher=fetcher,
                stats=stats,
            )
        else:  # html
            return self._process_html_entry_point(
                entry_point=entry_point,
                source=source,
                fetcher=fetcher,
                stats=stats,
            )
    
    def _process_rss_entry_point(
        self,
        entry_point: EntryPoint,
        source: SourceConfig,
        fetcher: HTTPFetcher,
        stats: DiscoveryStats,
    ) -> List[ExtractedURL]:
        """Process an RSS entry point."""
        urls: List[ExtractedURL] = []
        
        # Fetch RSS feed
        result = fetcher.fetch(entry_point.url)
        stats.pages_fetched += 1
        
        if not result.success:
            stats.errors.append(f"RSS fetch failed: {result.error}")
            return urls
        
        # Validate content type
        if result.content_type not in (ContentType.RSS, ContentType.XML):
            logger.warning(f"Unexpected content type for RSS: {result.content_type}")
        
        # Get field mapping from config
        field_mapping = None
        if source.list.rss and source.list.rss.fields:
            field_mapping = dict(source.list.rss.fields)
        
        # Parse RSS
        parse_result = self.parser.parse_rss(
            xml_content=result.content or "",
            field_mapping=field_mapping,
        )
        
        if not parse_result.success:
            stats.errors.append(f"RSS parse failed: {parse_result.error}")
            return urls
        
        # Create URL extractor
        extractor_config = URLExtractorConfig(
            base_url=source.base_url,
            url_regex_allow=source.list.html.extract_links.url_regex_allow if source.list.html else None,
            url_regex_deny=source.list.html.extract_links.url_regex_deny if source.list.html else None,
        )
        extractor = URLExtractor(extractor_config)
        
        # Convert RSS items to ExtractedURLs
        rss_items = [item for item in parse_result.links if isinstance(item, RSSItem)]
        extracted = extractor.extract_from_rss_items(
            items=[{"url": item.url, "title": item.title} for item in rss_items],
            url_field="url",
        )
        
        stats.total_links_found += len(extracted)
        urls.extend(extracted)
        
        logger.info(f"RSS {entry_point.url}: found {len(extracted)} URLs")
        return urls
    
    def _process_html_entry_point(
        self,
        entry_point: EntryPoint,
        source: SourceConfig,
        fetcher: HTTPFetcher,
        stats: DiscoveryStats,
    ) -> List[ExtractedURL]:
        """Process an HTML entry point with pagination support."""
        urls: List[ExtractedURL] = []
        seen_on_page: Set[str] = set()
        
        # Get HTML config
        if not source.list.html:
            stats.errors.append("HTML entry point but no list.html config")
            return urls
        
        html_config = source.list.html
        link_selector = html_config.extract_links.selector
        
        # Get pagination config
        pagination = source.pagination
        max_pages = pagination.max_pages if pagination.enabled else 1
        
        # Create URL extractor
        extractor_config = URLExtractorConfig(
            base_url=source.base_url,
            url_regex_allow=html_config.extract_links.url_regex_allow,
            url_regex_deny=html_config.extract_links.url_regex_deny,
        )
        extractor = URLExtractor(extractor_config)
        
        current_url = entry_point.url
        page_num = 1
        
        while page_num <= max_pages:
            # RAM check per page
            if page_num > 1 and not self.ram_guard.can_proceed(log_status=False):
                logger.warning(f"RAM high during pagination, stopping at page {page_num}")
                break
            
            # Fetch page
            result = fetcher.fetch(current_url)
            stats.pages_fetched += 1
            
            if not result.success:
                stats.errors.append(f"Page {page_num} fetch failed: {result.error}")
                break
            
            # Parse HTML
            next_selector = pagination.next_selector if pagination.enabled else None
            parse_result = self.parser.parse_html(
                html=result.content or "",
                link_selector=link_selector,
                page_url=current_url,
                next_page_selector=next_selector,
            )
            
            if not parse_result.success:
                stats.errors.append(f"Page {page_num} parse failed: {parse_result.error}")
                break
            
            # Extract URLs
            extracted = extractor.extract_from_elements(
                elements=parse_result.links,
                page_url=current_url,
            )
            
            # Count new URLs on this page
            new_on_page = [u for u in extracted if u.normalized_url not in seen_on_page]
            for u in new_on_page:
                seen_on_page.add(u.normalized_url)
            
            stats.total_links_found += len(extracted)
            urls.extend(new_on_page)
            
            logger.info(
                f"Page {page_num} of {entry_point.url}: "
                f"found {len(extracted)} links, {len(new_on_page)} new"
            )
            
            # Check if we should continue pagination
            if not pagination.enabled:
                break
            
            # Stop if no new links found
            if pagination.stop_if_no_new_links and len(new_on_page) == 0:
                logger.info("No new links on page, stopping pagination")
                break
            
            # Get next page URL
            next_url = self._get_next_page_url(
                current_url=current_url,
                parse_result_next_url=parse_result.next_page_url,
                page_param=pagination.page_param,
                page_num=page_num + 1,
            )
            
            if not next_url:
                break
            
            current_url = next_url
            page_num += 1
        
        return urls
    
    def _get_next_page_url(
        self,
        current_url: str,
        parse_result_next_url: Optional[str],
        page_param: Optional[str],
        page_num: int,
    ) -> Optional[str]:
        """Determine next page URL."""
        # First try: use next link from HTML
        if parse_result_next_url:
            return parse_result_next_url
        
        # Second try: increment page parameter
        if page_param:
            return self._build_page_url(current_url, page_param, page_num)
        
        return None
    
    def _build_page_url(self, base_url: str, page_param: str, page_num: int) -> str:
        """Build URL with page parameter."""
        parsed = urlparse(base_url)
        params = parse_qs(parsed.query)
        params[page_param] = [str(page_num)]
        
        new_query = urlencode(params, doseq=True)
        return urlunparse((
            parsed.scheme,
            parsed.netloc,
            parsed.path,
            parsed.params,
            new_query,
            "",
        ))


def discover_source(
    source: SourceConfig,
    existing_urls: Optional[Set[str]] = None,
    ram_warning_threshold: float = 70.0,
    ram_critical_threshold: float = 85.0,
) -> DiscoveryResult:
    """
    Convenience function to discover articles for a source.
    
    Args:
        source: Source configuration
        existing_urls: URLs already in database
        ram_warning_threshold: RAM % for warning
        ram_critical_threshold: RAM % to stop
        
    Returns:
        DiscoveryResult with candidate URLs
    """
    guard = RAMGuard(
        warning_threshold=ram_warning_threshold,
        critical_threshold=ram_critical_threshold,
    )
    
    engine = DiscoveryEngine(ram_guard=guard)
    return engine.discover(source, existing_urls)
