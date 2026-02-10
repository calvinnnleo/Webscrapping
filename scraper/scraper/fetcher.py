"""
HTTP fetcher module with session management, retry logic, and robots.txt compliance.
"""
from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, Optional
from urllib.parse import urlparse

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from .robots_checker import RobotsChecker

logger = logging.getLogger(__name__)


class ContentType(Enum):
    HTML = "html"
    XML = "xml"
    RSS = "rss"
    JSON = "json"
    UNKNOWN = "unknown"


@dataclass
class FetchResult:
    """Result of a fetch operation."""
    url: str
    success: bool
    status_code: Optional[int] = None
    content: Optional[str] = None
    content_type: ContentType = ContentType.UNKNOWN
    error: Optional[str] = None
    elapsed_ms: float = 0.0
    final_url: Optional[str] = None  # After redirects


@dataclass
class FetcherConfig:
    """Configuration for HTTP fetcher."""
    timeout_sec: int = 15
    retries: int = 2
    rate_limit_ms: int = 1000
    headers: Dict[str, str] = field(default_factory=dict)
    respect_robots_txt: bool = True
    
    # Default headers if not provided
    # Use browser-like UA for compatibility, but robots.txt is checked separately
    # with the bot identifier (SPIL-Scraper/1.0)
    default_user_agent: str = (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    )
    bot_user_agent: str = "SPIL-Scraper/1.0 (+https://github.com/kruzzzzz/scraper_spil)"
    default_accept: str = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
    default_accept_language: str = "id-ID,id;q=0.9,en;q=0.8"


class HTTPFetcher:
    """
    HTTP fetcher with session reuse, retry logic, and rate limiting.
    
    Usage:
        config = FetcherConfig(timeout_sec=15, rate_limit_ms=1200)
        fetcher = HTTPFetcher(config)
        
        result = fetcher.fetch("https://example.com/page")
        if result.success:
            print(result.content)
    """
    
    def __init__(self, config: Optional[FetcherConfig] = None):
        self.config = config or FetcherConfig()
        self._session: Optional[requests.Session] = None
        self._last_request_time: float = 0.0
        self._domain_last_request: Dict[str, float] = {}
        
        # Robots.txt compliance
        self._robots_checker: Optional[RobotsChecker] = None
        if self.config.respect_robots_txt:
            self._robots_checker = RobotsChecker(
                user_agent=self.config.bot_user_agent
            )
    
    @property
    def session(self) -> requests.Session:
        """Get or create the HTTP session with retry configuration."""
        if self._session is None:
            self._session = self._create_session()
        return self._session
    
    def _create_session(self) -> requests.Session:
        """Create a new session with retry adapter."""
        session = requests.Session()
        
        # Configure retry strategy
        retry_strategy = Retry(
            total=self.config.retries,
            backoff_factor=0.5,
            status_forcelist=[429, 500, 502, 503, 504],
            allowed_methods=["GET", "HEAD"],
        )
        
        adapter = HTTPAdapter(max_retries=retry_strategy)
        session.mount("http://", adapter)
        session.mount("https://", adapter)
        
        # Set default headers
        headers = {
            "User-Agent": self.config.default_user_agent,
            "Accept": self.config.default_accept,
            "Accept-Language": self.config.default_accept_language,
        }
        headers.update(self.config.headers)
        session.headers.update(headers)
        
        return session
    
    def _get_domain(self, url: str) -> str:
        """Extract domain from URL for rate limiting."""
        parsed = urlparse(url)
        return parsed.netloc
    
    def _wait_rate_limit(self, url: str) -> None:
        """Wait to respect rate limit for the domain."""
        if self.config.rate_limit_ms <= 0:
            return
        
        domain = self._get_domain(url)
        last_request = self._domain_last_request.get(domain, 0.0)
        
        elapsed_ms = (time.time() - last_request) * 1000
        wait_ms = self.config.rate_limit_ms - elapsed_ms
        
        if wait_ms > 0:
            logger.debug(f"Rate limiting: waiting {wait_ms:.0f}ms for {domain}")
            time.sleep(wait_ms / 1000)
        
        self._domain_last_request[domain] = time.time()
    
    def _detect_content_type(self, response: requests.Response) -> ContentType:
        """Detect content type from response headers."""
        content_type = response.headers.get("Content-Type", "").lower()
        
        if "application/rss+xml" in content_type or "application/atom+xml" in content_type:
            return ContentType.RSS
        elif "application/xml" in content_type or "text/xml" in content_type:
            return ContentType.XML
        elif "application/json" in content_type:
            return ContentType.JSON
        elif "text/html" in content_type:
            return ContentType.HTML
        
        # Fallback: check content for RSS/XML markers
        content_start = response.text[:500].lower() if response.text else ""
        if "<rss" in content_start or "<feed" in content_start:
            return ContentType.RSS
        elif "<?xml" in content_start:
            return ContentType.XML
        elif "<html" in content_start or "<!doctype html" in content_start:
            return ContentType.HTML
        
        return ContentType.UNKNOWN
    
    def fetch(
        self,
        url: str,
        headers: Optional[Dict[str, str]] = None,
        allow_redirects: bool = True,
    ) -> FetchResult:
        """
        Fetch a URL with robots.txt check, rate limiting, and error handling.
        
        Args:
            url: URL to fetch
            headers: Additional headers for this request
            allow_redirects: Whether to follow redirects
            
        Returns:
            FetchResult with content or error information
        """
        start_time = time.time()
        
        try:
            # Robots.txt compliance check
            if self._robots_checker and not self._robots_checker.can_fetch(url):
                logger.info(f"Blocked by robots.txt: {url}")
                return FetchResult(
                    url=url,
                    success=False,
                    error="Blocked by robots.txt",
                    elapsed_ms=(time.time() - start_time) * 1000,
                )
            
            # Apply crawl-delay from robots.txt if higher than configured rate limit
            if self._robots_checker:
                crawl_delay = self._robots_checker.get_crawl_delay(url)
                if crawl_delay and (crawl_delay * 1000) > self.config.rate_limit_ms:
                    domain = self._get_domain(url)
                    last_req = self._domain_last_request.get(domain, 0.0)
                    elapsed = time.time() - last_req
                    if elapsed < crawl_delay:
                        wait = crawl_delay - elapsed
                        logger.debug(f"Respecting Crawl-delay: waiting {wait:.1f}s for {domain}")
                        time.sleep(wait)
            
            # Rate limit
            self._wait_rate_limit(url)
            
            # Make request
            request_headers = dict(self.session.headers)
            if headers:
                request_headers.update(headers)
            
            response = self.session.get(
                url,
                headers=request_headers,
                timeout=self.config.timeout_sec,
                allow_redirects=allow_redirects,
            )
            
            elapsed_ms = (time.time() - start_time) * 1000
            
            # Check status
            if response.status_code != 200:
                return FetchResult(
                    url=url,
                    success=False,
                    status_code=response.status_code,
                    error=f"HTTP {response.status_code}",
                    elapsed_ms=elapsed_ms,
                    final_url=response.url,
                )
            
            # Detect content type
            content_type = self._detect_content_type(response)
            
            # Validate expected content types
            if content_type == ContentType.UNKNOWN:
                logger.warning(f"Unknown content type for {url}: {response.headers.get('Content-Type')}")
            
            return FetchResult(
                url=url,
                success=True,
                status_code=response.status_code,
                content=response.text,
                content_type=content_type,
                elapsed_ms=elapsed_ms,
                final_url=response.url,
            )
            
        except requests.Timeout:
            elapsed_ms = (time.time() - start_time) * 1000
            return FetchResult(
                url=url,
                success=False,
                error=f"Timeout after {self.config.timeout_sec}s",
                elapsed_ms=elapsed_ms,
            )
        except requests.ConnectionError as e:
            elapsed_ms = (time.time() - start_time) * 1000
            return FetchResult(
                url=url,
                success=False,
                error=f"Connection error: {e}",
                elapsed_ms=elapsed_ms,
            )
        except requests.RequestException as e:
            elapsed_ms = (time.time() - start_time) * 1000
            return FetchResult(
                url=url,
                success=False,
                error=f"Request error: {e}",
                elapsed_ms=elapsed_ms,
            )
    
    def close(self) -> None:
        """Close the session."""
        if self._session is not None:
            self._session.close()
            self._session = None
    
    def __enter__(self) -> "HTTPFetcher":
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.close()


def create_fetcher_from_config(fetch_config) -> HTTPFetcher:
    """
    Create HTTPFetcher from SourceConfig.fetch configuration.
    
    Args:
        fetch_config: FetchConfig from config_schema
        
    Returns:
        Configured HTTPFetcher instance
    """
    config = FetcherConfig(
        timeout_sec=fetch_config.timeout_sec,
        retries=fetch_config.retries,
        rate_limit_ms=fetch_config.rate_limit_ms,
        headers=dict(fetch_config.headers),
    )
    return HTTPFetcher(config)
