"""
URL extraction and normalization utilities.
"""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from typing import List, Optional, Set
from urllib.parse import parse_qs, urlencode, urljoin, urlparse, urlunparse

logger = logging.getLogger(__name__)


# Common non-article URL patterns (to exclude)
NON_ARTICLE_PATTERNS = [
    r"/tag/",
    r"/tags/",
    r"/category/",
    r"/kategori/",
    r"/author/",
    r"/penulis/",
    r"/search",
    r"/login",
    r"/register",
    r"/video/",
    r"/galeri/",
    r"/gallery/",
    r"/foto/",
    r"/photo/",
    r"/index\.html?$",
    r"/page/\d+/?$",
    r"\?.*page=",
    r"#",
    r"javascript:",
    r"mailto:",
    r"tel:",
    r"\.pdf$",
    r"\.jpg$",
    r"\.png$",
    r"\.gif$",
]


@dataclass
class ExtractedURL:
    """A URL extracted from a list page."""
    original_url: str
    normalized_url: str
    canonical_url: Optional[str] = None
    source_page: Optional[str] = None


@dataclass
class URLExtractorConfig:
    """Configuration for URL extraction."""
    base_url: str
    url_regex_allow: Optional[str] = None
    url_regex_deny: Optional[str] = None
    require_same_domain: bool = True
    strip_fragments: bool = True
    strip_query_params: Optional[List[str]] = None  # params to strip
    keep_query_params: Optional[List[str]] = None   # only keep these params


class URLNormalizer:
    """
    Normalize URLs for consistent comparison and storage.
    """
    
    def __init__(
        self,
        base_url: str,
        strip_fragments: bool = True,
        strip_query_params: Optional[List[str]] = None,
        keep_query_params: Optional[List[str]] = None,
    ):
        self.base_url = base_url
        self.base_domain = urlparse(base_url).netloc
        self.strip_fragments = strip_fragments
        self.strip_query_params = set(strip_query_params or [])
        self.keep_query_params = set(keep_query_params) if keep_query_params else None
    
    def make_absolute(self, url: str, page_url: str) -> str:
        """Convert relative URL to absolute using page URL as base."""
        if not url:
            return ""
        
        # Already absolute
        if url.startswith(("http://", "https://")):
            return url
        
        # Protocol-relative
        if url.startswith("//"):
            parsed_base = urlparse(page_url)
            return f"{parsed_base.scheme}:{url}"
        
        # Relative URL - use urljoin
        return urljoin(page_url, url)
    
    def normalize(self, url: str, page_url: Optional[str] = None) -> str:
        """
        Normalize a URL for consistent storage and comparison.
        
        Args:
            url: URL to normalize
            page_url: Page URL for making relative URLs absolute
            
        Returns:
            Normalized URL string
        """
        if not url:
            return ""
        
        # Make absolute
        if page_url:
            url = self.make_absolute(url, page_url)
        
        parsed = urlparse(url)
        
        # Strip fragment if configured
        fragment = "" if self.strip_fragments else parsed.fragment
        
        # Process query params
        query = parsed.query
        if query and (self.strip_query_params or self.keep_query_params):
            params = parse_qs(query, keep_blank_values=True)
            
            if self.keep_query_params:
                # Keep only specified params
                params = {k: v for k, v in params.items() if k in self.keep_query_params}
            elif self.strip_query_params:
                # Remove specified params
                params = {k: v for k, v in params.items() if k not in self.strip_query_params}
            
            query = urlencode(params, doseq=True) if params else ""
        
        # Rebuild URL
        normalized = urlunparse((
            parsed.scheme.lower(),
            parsed.netloc.lower(),
            parsed.path.rstrip("/") if parsed.path != "/" else "/",
            parsed.params,
            query,
            fragment,
        ))
        
        return normalized
    
    def is_same_domain(self, url: str) -> bool:
        """Check if URL belongs to the same domain."""
        try:
            parsed = urlparse(url)
            url_domain = parsed.netloc.lower()
            base_domain = self.base_domain.lower()
            
            # Exact match or subdomain match
            return url_domain == base_domain or url_domain.endswith(f".{base_domain}")
        except Exception:
            return False


class URLExtractor:
    """
    Extract and filter article URLs from HTML content.
    """
    
    def __init__(self, config: URLExtractorConfig):
        self.config = config
        self.normalizer = URLNormalizer(
            base_url=config.base_url,
            strip_fragments=config.strip_fragments,
            strip_query_params=config.strip_query_params,
            keep_query_params=config.keep_query_params,
        )
        
        # Compile regex patterns
        self._allow_pattern = re.compile(config.url_regex_allow) if config.url_regex_allow else None
        self._deny_pattern = re.compile(config.url_regex_deny) if config.url_regex_deny else None
        self._non_article_patterns = [re.compile(p, re.IGNORECASE) for p in NON_ARTICLE_PATTERNS]
    
    def is_valid_article_url(self, url: str) -> bool:
        """
        Check if URL passes all validation rules.
        
        Rules applied:
        1. Must be valid URL
        2. Must match same domain (if required)
        3. Must not match deny pattern
        4. Must match allow pattern (if specified)
        5. Must not match common non-article patterns
        
        Returns:
            True if URL is a valid article candidate
        """
        if not url:
            return False
        
        try:
            parsed = urlparse(url)
            
            # Must have scheme and netloc
            if not parsed.scheme or not parsed.netloc:
                return False
            
            # Check same domain
            if self.config.require_same_domain and not self.normalizer.is_same_domain(url):
                return False
            
            # Check deny pattern first (blacklist)
            if self._deny_pattern and self._deny_pattern.search(url):
                return False
            
            # Check non-article patterns
            for pattern in self._non_article_patterns:
                if pattern.search(url):
                    return False
            
            # Check allow pattern (whitelist)
            if self._allow_pattern and not self._allow_pattern.search(url):
                return False
            
            return True
            
        except Exception as e:
            logger.debug(f"URL validation error for {url}: {e}")
            return False
    
    def extract_from_elements(
        self,
        elements: List,  # List of BeautifulSoup elements
        page_url: str,
    ) -> List[ExtractedURL]:
        """
        Extract URLs from BeautifulSoup elements.
        
        Args:
            elements: List of <a> elements from BeautifulSoup
            page_url: The page URL these links were found on
            
        Returns:
            List of valid ExtractedURL objects
        """
        seen: Set[str] = set()
        results: List[ExtractedURL] = []
        
        for elem in elements:
            href = elem.get("href", "")
            if not href:
                continue
            
            # Make absolute
            absolute_url = self.normalizer.make_absolute(href, page_url)
            
            # Validate
            if not self.is_valid_article_url(absolute_url):
                continue
            
            # Normalize for dedup
            normalized = self.normalizer.normalize(absolute_url, page_url)
            
            if normalized in seen:
                continue
            seen.add(normalized)
            
            results.append(ExtractedURL(
                original_url=href,
                normalized_url=normalized,
                source_page=page_url,
            ))
        
        return results
    
    def extract_from_rss_items(
        self,
        items: List[dict],
        url_field: str = "url",
    ) -> List[ExtractedURL]:
        """
        Extract URLs from parsed RSS items.
        
        Args:
            items: List of dicts with RSS item data
            url_field: Key in dict containing the URL
            
        Returns:
            List of valid ExtractedURL objects
        """
        seen: Set[str] = set()
        results: List[ExtractedURL] = []
        
        for item in items:
            url = item.get(url_field, "")
            if not url:
                continue
            
            # Make absolute (RSS URLs usually absolute but just in case)
            absolute_url = self.normalizer.make_absolute(url, self.config.base_url)
            
            if not self.is_valid_article_url(absolute_url):
                continue
            
            normalized = self.normalizer.normalize(absolute_url)
            
            if normalized in seen:
                continue
            seen.add(normalized)
            
            results.append(ExtractedURL(
                original_url=url,
                normalized_url=normalized,
            ))
        
        return results


def deduplicate_urls(
    urls: List[ExtractedURL],
    existing_urls: Optional[Set[str]] = None,
) -> List[ExtractedURL]:
    """
    Remove duplicate URLs from list.
    
    Args:
        urls: List of ExtractedURL to deduplicate
        existing_urls: Set of URLs already processed (e.g., from DB)
        
    Returns:
        Deduplicated list of ExtractedURL
    """
    existing = existing_urls or set()
    seen: Set[str] = set()
    results: List[ExtractedURL] = []
    
    for url in urls:
        # Check normalized URL
        if url.normalized_url in seen or url.normalized_url in existing:
            continue
        
        # Also check canonical if available
        if url.canonical_url and (url.canonical_url in seen or url.canonical_url in existing):
            continue
        
        seen.add(url.normalized_url)
        if url.canonical_url:
            seen.add(url.canonical_url)
        
        results.append(url)
    
    return results
