"""
Robots.txt compliance checker.

Ensures scraping respects robots.txt directives for ethical and legal compliance.
"""

from __future__ import annotations

import logging
import time
from typing import Dict, Optional
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

logger = logging.getLogger(__name__)


class RobotsChecker:
    """
    Check robots.txt for URL access permissions.

    Caches robots.txt per domain to avoid repeated fetches.

    Usage:
        checker = RobotsChecker(user_agent="SPIL-Scraper/1.0")

        if checker.can_fetch("https://kompas.com/article/123"):
            # OK to scrape
            ...
        else:
            # Blocked by robots.txt
            logger.info("Blocked by robots.txt")

        # Get crawl delay if specified
        delay = checker.get_crawl_delay("https://kompas.com")
    """

    DEFAULT_USER_AGENT = "SPIL-Scraper/1.0"

    def __init__(
        self,
        user_agent: str = DEFAULT_USER_AGENT,
        cache_ttl_sec: float = 3600.0,  # 1 hour cache
    ):
        self.user_agent = user_agent
        self.cache_ttl_sec = cache_ttl_sec
        self._cache: Dict[str, _CachedRobots] = {}

    def can_fetch(self, url: str) -> bool:
        """
        Check if URL is allowed by robots.txt.

        Args:
            url: Full URL to check

        Returns:
            True if allowed (or robots.txt unavailable), False if disallowed
        """
        try:
            parser = self._get_parser(url)
            if parser is None:
                return True  # If can't fetch robots.txt, allow (permissive)

            return parser.can_fetch(self.user_agent, url)
        except Exception as e:
            logger.warning(f"Error checking robots.txt for {url}: {e}")
            return True  # Permissive on error

    def get_crawl_delay(self, url: str) -> Optional[float]:
        """
        Get the Crawl-delay directive from robots.txt.

        Args:
            url: URL (used to determine domain)

        Returns:
            Crawl delay in seconds, or None if not specified
        """
        try:
            parser = self._get_parser(url)
            if parser is None:
                return None

            delay = parser.crawl_delay(self.user_agent)
            if delay is not None:
                return float(delay)

            # Try wildcard
            delay = parser.crawl_delay("*")
            if delay is not None:
                return float(delay)

            return None
        except Exception:
            return None

    def _get_parser(self, url: str) -> Optional[RobotFileParser]:
        """Get or create robots.txt parser for URL's domain."""
        domain = self._get_domain(url)

        # Check cache
        cached = self._cache.get(domain)
        if cached and not cached.is_expired(self.cache_ttl_sec):
            return cached.parser

        # Fetch and parse robots.txt
        robots_url = self._get_robots_url(url)
        parser = RobotFileParser()
        parser.set_url(robots_url)

        try:
            parser.read()
            self._cache[domain] = _CachedRobots(parser=parser, fetched_at=time.time())
            logger.debug(f"Loaded robots.txt from {robots_url}")
            return parser
        except Exception as e:
            logger.warning(f"Could not fetch robots.txt from {robots_url}: {e}")
            # Cache the failure to avoid repeated attempts
            self._cache[domain] = _CachedRobots(parser=None, fetched_at=time.time())
            return None

    @staticmethod
    def _get_domain(url: str) -> str:
        parsed = urlparse(url)
        return parsed.netloc

    @staticmethod
    def _get_robots_url(url: str) -> str:
        parsed = urlparse(url)
        return f"{parsed.scheme}://{parsed.netloc}/robots.txt"


class _CachedRobots:
    """Cache entry for robots.txt."""

    def __init__(self, parser: Optional[RobotFileParser], fetched_at: float):
        self.parser = parser
        self.fetched_at = fetched_at

    def is_expired(self, ttl_sec: float) -> bool:
        return (time.time() - self.fetched_at) > ttl_sec
