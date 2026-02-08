"""
Article parser - extracts metadata and content from article pages.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional, Tuple

from bs4 import BeautifulSoup, Tag

logger = logging.getLogger(__name__)


# Elements to remove before content extraction
NOISE_TAGS = [
    "script",
    "style",
    "noscript",
    "iframe",
    "svg",
    "canvas",
    "nav",
    "header",
    "footer",
    "aside",
    "form",
    "button",
    "input",
    "select",
    "textarea",
    "video",
    "audio",
    "embed",
    "object",
    "figure.ad",
    ".advertisement",
    ".ads",
    ".social-share",
    ".related-posts",
    ".comments",
    ".sidebar",
]


@dataclass
class ArticleData:
    """Extracted article data."""

    url: str
    canonical_url: Optional[str] = None
    title: Optional[str] = None
    published_at: Optional[datetime] = None
    published_at_raw: Optional[str] = None
    author: Optional[str] = None
    content_text: str = ""
    content_html: str = ""
    thumbnail_url: Optional[str] = None
    word_count: int = 0
    char_count: int = 0
    extraction_method: str = ""  # "selector", "article_tag", "heuristic"
    is_valid: bool = False
    validation_errors: List[str] = field(default_factory=list)
    extra: Dict[str, str] = field(default_factory=dict)


@dataclass
class ArticleSelectors:
    """CSS selectors for article extraction."""

    canonical: List[str] = field(default_factory=list)
    title: List[str] = field(default_factory=list)
    published_at: List[str] = field(default_factory=list)
    author: List[str] = field(default_factory=list)
    content: List[str] = field(default_factory=list)
    thumbnail: List[str] = field(default_factory=list)


class DateParser:
    """
    Parse various date formats commonly found in news articles.
    """

    # Common date patterns in Indonesian/international news
    DATE_PATTERNS = [
        # ISO 8601
        r"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:[+-]\d{2}:?\d{2}|Z)?)",
        # YYYY-MM-DD HH:MM:SS
        r"(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})",
        # YYYY-MM-DD
        r"(\d{4}-\d{2}-\d{2})",
        # DD/MM/YYYY HH:MM
        r"(\d{2}/\d{2}/\d{4}\s+\d{2}:\d{2})",
        # DD Month YYYY
        r"(\d{1,2}\s+(?:Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember|January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})",
    ]

    MONTH_MAP_ID = {
        "januari": 1,
        "februari": 2,
        "maret": 3,
        "april": 4,
        "mei": 5,
        "juni": 6,
        "juli": 7,
        "agustus": 8,
        "september": 9,
        "oktober": 10,
        "november": 11,
        "desember": 12,
    }

    MONTH_MAP_EN = {
        "january": 1,
        "february": 2,
        "march": 3,
        "april": 4,
        "may": 5,
        "june": 6,
        "july": 7,
        "august": 8,
        "september": 9,
        "october": 10,
        "november": 11,
        "december": 12,
    }

    @classmethod
    def parse(cls, date_str: str) -> Optional[datetime]:
        """Parse date string to datetime object."""
        if not date_str:
            return None

        date_str = date_str.strip()

        # Try ISO 8601 first
        try:
            # Handle timezone suffixes
            clean = date_str.replace("Z", "+00:00")
            if "+" in clean or (clean.count("-") > 2):
                return datetime.fromisoformat(clean)
        except (ValueError, TypeError):
            pass

        # Try standard formats
        formats = [
            "%Y-%m-%d %H:%M:%S",
            "%Y-%m-%d",
            "%d/%m/%Y %H:%M",
            "%d/%m/%Y",
            "%Y/%m/%d",
        ]

        for fmt in formats:
            try:
                return datetime.strptime(date_str, fmt)
            except ValueError:
                continue

        # Try Indonesian month names
        for month_name, month_num in cls.MONTH_MAP_ID.items():
            if month_name in date_str.lower():
                try:
                    match = re.search(
                        r"(\d{1,2})\s+" + month_name + r"\s+(\d{4})", date_str.lower()
                    )
                    if match:
                        day, year = int(match.group(1)), int(match.group(2))
                        return datetime(year, month_num, day)
                except (ValueError, AttributeError):
                    continue

        # Try English month names
        for month_name, month_num in cls.MONTH_MAP_EN.items():
            if month_name in date_str.lower():
                try:
                    match = re.search(
                        r"(\d{1,2})\s+" + month_name + r"\s+(\d{4})", date_str.lower()
                    )
                    if match:
                        day, year = int(match.group(1)), int(match.group(2))
                        return datetime(year, month_num, day)
                except (ValueError, AttributeError):
                    continue

        logger.debug(f"Could not parse date: {date_str}")
        return None


class ArticleParser:
    """
    Parse article pages to extract metadata and content.

    Usage:
        selectors = ArticleSelectors(
            title=['meta[property="og:title"]', 'h1'],
            content=['article', '.post-content'],
        )
        parser = ArticleParser(selectors)
        article = parser.parse(html, url)
    """

    def __init__(
        self,
        selectors: ArticleSelectors,
        parser: str = "lxml",
        min_content_words: int = 80,
    ):
        """
        Args:
            selectors: CSS selectors for extraction
            parser: BeautifulSoup parser to use
            min_content_words: Minimum words for valid content
        """
        self.selectors = selectors
        self.parser = parser
        self.min_content_words = min_content_words
        self.date_parser = DateParser()

    def parse(self, html: str, url: str) -> ArticleData:
        """
        Parse article HTML and extract data.

        Args:
            html: Raw HTML content
            url: Article URL

        Returns:
            ArticleData with extracted information
        """
        article = ArticleData(url=url)

        try:
            soup = BeautifulSoup(html, self.parser)

            # Remove noise elements first
            self._remove_noise(soup)

            # Extract metadata
            article.canonical_url = self._extract_canonical(soup)
            article.title = self._extract_title(soup)
            article.published_at_raw = self._extract_published_at_raw(soup)
            article.published_at = self.date_parser.parse(
                article.published_at_raw or ""
            )
            article.author = self._extract_author(soup)
            article.thumbnail_url = self._extract_thumbnail(soup)

            # Extract content
            content_html, content_text, method = self._extract_content(soup)
            article.content_html = content_html
            article.content_text = content_text
            article.extraction_method = method

            # Calculate stats
            article.word_count = len(content_text.split())
            article.char_count = len(content_text)

            # Validate
            article.is_valid, article.validation_errors = self._validate(article)

        except Exception as e:
            logger.error(f"Parse error for {url}: {e}")
            article.validation_errors.append(f"Parse error: {e}")

        return article

    def _remove_noise(self, soup: BeautifulSoup) -> None:
        """Remove non-content elements from soup."""
        for selector in NOISE_TAGS:
            for elem in soup.select(selector):
                elem.decompose()

    def _extract_canonical(self, soup: BeautifulSoup) -> Optional[str]:
        """Extract canonical URL."""
        selectors = self.selectors.canonical or ['link[rel="canonical"]']

        for selector in selectors:
            elem = soup.select_one(selector)
            if elem:
                href = elem.get("href")
                if href and isinstance(href, str):
                    return href
        return None

    def _extract_title(self, soup: BeautifulSoup) -> Optional[str]:
        """Extract article title with fallback chain."""
        # Try configured selectors first
        for selector in self.selectors.title:
            elem = soup.select_one(selector)
            if elem:
                # Handle meta tags
                if elem.name == "meta":
                    content = elem.get("content")
                    if content and isinstance(content, str):
                        return content.strip()
                else:
                    text = elem.get_text(strip=True)
                    if text:
                        return text

        # Fallback to <title> tag
        title_elem = soup.find("title")
        if title_elem:
            return title_elem.get_text(strip=True)

        return None

    def _extract_published_at_raw(self, soup: BeautifulSoup) -> Optional[str]:
        """Extract raw published date string."""
        # Try configured selectors
        for selector in self.selectors.published_at:
            elem = soup.select_one(selector)
            if elem:
                # Handle meta tags
                if elem.name == "meta":
                    content = elem.get("content")
                    if content and isinstance(content, str):
                        return content
                # Handle time tags with datetime attr
                elif elem.name == "time":
                    dt = elem.get("datetime")
                    if dt and isinstance(dt, str):
                        return dt
                    # Fallback to text content
                    text = elem.get_text(strip=True)
                    if text:
                        return text
                else:
                    text = elem.get_text(strip=True)
                    if text:
                        return text

        # Additional common patterns
        fallback_selectors = [
            'meta[property="article:published_time"]',
            'meta[name="pubdate"]',
            'meta[name="publishdate"]',
            "time[datetime]",
            ".date",
            ".post-date",
            ".article-date",
            ".publish-date",
            '[itemprop="datePublished"]',
        ]

        for selector in fallback_selectors:
            if selector in self.selectors.published_at:
                continue  # Already tried

            elem = soup.select_one(selector)
            if elem:
                if elem.name == "meta":
                    content = elem.get("content")
                    if content and isinstance(content, str):
                        return content
                elif elem.name == "time":
                    dt = elem.get("datetime")
                    if dt and isinstance(dt, str):
                        return dt
                text = elem.get_text(strip=True)
                if text:
                    return text

        return None

    def _extract_author(self, soup: BeautifulSoup) -> Optional[str]:
        """Extract author name."""
        # Try configured selectors
        for selector in self.selectors.author:
            elem = soup.select_one(selector)
            if elem:
                if elem.name == "meta":
                    content = elem.get("content")
                    if content and isinstance(content, str):
                        return content.strip()
                text = elem.get_text(strip=True)
                if text:
                    return text

        # Fallback selectors
        fallback = [
            'meta[name="author"]',
            'meta[property="article:author"]',
            '[itemprop="author"]',
            ".author",
            ".byline",
            ".post-author",
            '[rel="author"]',
        ]

        for selector in fallback:
            if selector in self.selectors.author:
                continue
            elem = soup.select_one(selector)
            if elem:
                if elem.name == "meta":
                    content = elem.get("content")
                    if content and isinstance(content, str):
                        return content.strip()
                text = elem.get_text(strip=True)
                if text:
                    return text

        return None

    def _extract_thumbnail(self, soup: BeautifulSoup) -> Optional[str]:
        """Extract thumbnail/featured image URL."""
        selectors = self.selectors.thumbnail or [
            'meta[property="og:image"]',
            'meta[name="twitter:image"]',
            '[itemprop="image"]',
        ]

        for selector in selectors:
            elem = soup.select_one(selector)
            if elem:
                # Meta tag
                if elem.name == "meta":
                    content = elem.get("content")
                    if content and isinstance(content, str):
                        return content
                # Image tag
                elif elem.name == "img":
                    src = elem.get("src") or elem.get("data-src")
                    if src and isinstance(src, str):
                        return src
                # Other tags with content attr
                content = elem.get("content") or elem.get("src") or elem.get("href")
                if content and isinstance(content, str):
                    return content

        return None

    def _extract_content(self, soup: BeautifulSoup) -> Tuple[str, str, str]:
        """
        Extract article content with multiple strategies.

        Returns:
            Tuple of (content_html, content_text, extraction_method)
        """
        # Strategy 1: Use configured selectors
        for selector in self.selectors.content:
            elem = soup.select_one(selector)
            if elem:
                content_html = str(elem)
                content_text = self._extract_text_from_element(elem)
                if content_text and len(content_text.split()) >= 20:
                    return content_html, content_text, "selector"

        # Strategy 2: Look for <article> tag
        article_elem = soup.find("article")
        if article_elem:
            content_html = str(article_elem)
            content_text = self._extract_text_from_element(article_elem)
            if content_text and len(content_text.split()) >= 20:
                return content_html, content_text, "article_tag"

        # Strategy 3: Heuristic - find container with most paragraphs
        best_container = self._find_content_container_heuristic(soup)
        if best_container:
            content_html = str(best_container)
            content_text = self._extract_text_from_element(best_container)
            return content_html, content_text, "heuristic"

        # Fallback: extract all paragraphs from body
        body = soup.find("body") or soup
        content_text = self._extract_text_from_element(body)
        return "", content_text, "fallback"

    def _extract_text_from_element(self, elem: Tag) -> str:
        """Extract clean text from element, focusing on paragraphs."""
        texts = []

        # Get text from paragraphs and headings
        for tag in elem.find_all(["p", "h1", "h2", "h3", "h4", "h5", "h6", "li"]):
            text = tag.get_text(strip=True)
            if text and len(text) > 10:  # Skip very short fragments
                texts.append(text)

        # If no paragraphs found, get all text
        if not texts:
            text = elem.get_text(separator="\n", strip=True)
            texts = [line.strip() for line in text.split("\n") if line.strip()]

        return "\n\n".join(texts)

    def _find_content_container_heuristic(self, soup: BeautifulSoup) -> Optional[Tag]:
        """
        Find the main content container using heuristics.
        Looks for the container with most paragraphs or longest text.
        """
        candidates = []

        # Common content container selectors
        container_selectors = [
            "main",
            "[role='main']",
            ".content",
            ".post-content",
            ".article-content",
            ".entry-content",
            ".story-content",
            ".news-content",
            "#content",
            ".post-body",
            ".article-body",
        ]

        for selector in container_selectors:
            for elem in soup.select(selector):
                paragraphs = elem.find_all("p")
                text_length = len(elem.get_text())
                candidates.append((elem, len(paragraphs), text_length))

        # Also check divs with many paragraphs
        for div in soup.find_all("div"):
            paragraphs = div.find_all("p", recursive=False)
            if len(paragraphs) >= 3:
                text_length = len(div.get_text())
                candidates.append((div, len(paragraphs), text_length))

        if not candidates:
            return None

        # Sort by paragraph count, then text length
        candidates.sort(key=lambda x: (x[1], x[2]), reverse=True)
        return candidates[0][0]

    def _validate(self, article: ArticleData) -> Tuple[bool, List[str]]:
        """Validate extracted article data."""
        errors = []

        if not article.title:
            errors.append("Missing title")

        if not article.content_text:
            errors.append("Missing content")
        elif article.word_count < self.min_content_words:
            errors.append(
                f"Content too short: {article.word_count} words (min: {self.min_content_words})"
            )

        is_valid = len(errors) == 0
        return is_valid, errors


def create_parser_from_config(article_config, validation_config=None) -> ArticleParser:
    """
    Create ArticleParser from SourceConfig.article configuration.

    Args:
        article_config: ArticleConfig from config_schema
        validation_config: ValidationConfig from config_schema

    Returns:
        Configured ArticleParser instance
    """
    selectors = ArticleSelectors(
        canonical=list(article_config.selectors.canonical),
        title=list(article_config.selectors.title),
        published_at=list(article_config.selectors.published_at),
        author=list(article_config.selectors.author),
        thumbnail=list(article_config.selectors.thumbnail),
        content=list(article_config.selectors.content),
    )

    min_words = 80
    if validation_config:
        min_words = validation_config.min_words

    return ArticleParser(selectors=selectors, min_content_words=min_words)
