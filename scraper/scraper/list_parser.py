"""
List page parser for HTML and RSS content.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Dict, List, Optional
from urllib.parse import urljoin

from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)


@dataclass
class RSSItem:
    """Parsed RSS/Atom feed item."""
    url: str
    title: Optional[str] = None
    published_at: Optional[str] = None
    description: Optional[str] = None
    extra: Optional[Dict[str, str]] = None
    
    def __post_init__(self):
        if self.extra is None:
            self.extra = {}


@dataclass
class ListParseResult:
    """Result of parsing a list page."""
    success: bool
    links: List  # List of BeautifulSoup elements or RSSItem
    next_page_url: Optional[str] = None
    error: Optional[str] = None
    item_count: int = 0


class HTMLListParser:
    """
    Parse HTML list pages to extract article links.
    """
    
    def __init__(self, parser: str = "lxml"):
        """
        Args:
            parser: BeautifulSoup parser to use ('lxml', 'html.parser', etc.)
        """
        self.parser = parser
    
    def parse(
        self,
        html: str,
        link_selector: str,
        page_url: str,
        next_page_selector: Optional[str] = None,
    ) -> ListParseResult:
        """
        Parse HTML to extract article links.
        
        Args:
            html: Raw HTML content
            link_selector: CSS selector for article links
            page_url: URL of the page being parsed
            next_page_selector: Optional CSS selector for next page link
            
        Returns:
            ListParseResult with extracted links
        """
        try:
            soup = BeautifulSoup(html, self.parser)
            
            # Extract article links
            links = soup.select(link_selector)
            
            # Find next page URL if selector provided
            next_page_url = None
            if next_page_selector:
                next_page_url = self._find_next_page(soup, next_page_selector, page_url)
            
            return ListParseResult(
                success=True,
                links=links,
                next_page_url=next_page_url,
                item_count=len(links),
            )
            
        except Exception as e:
            logger.error(f"HTML parse error: {e}")
            return ListParseResult(
                success=False,
                links=[],
                error=str(e),
            )
    
    def _find_next_page(
        self,
        soup: BeautifulSoup,
        selector: str,
        page_url: str,
    ) -> Optional[str]:
        """Find next page URL from pagination."""
        try:
            next_elem = soup.select_one(selector)
            if next_elem:
                href = next_elem.get("href")
                if href and isinstance(href, str):
                    return urljoin(page_url, href)
        except Exception as e:
            logger.debug(f"Next page extraction failed: {e}")
        return None
    
    def extract_canonical(self, html: str) -> Optional[str]:
        """Extract canonical URL from HTML."""
        try:
            soup = BeautifulSoup(html, self.parser)
            canonical = soup.select_one('link[rel="canonical"]')
            if canonical:
                href = canonical.get("href")
                if isinstance(href, str):
                    return href
        except Exception:
            pass
        return None


class RSSParser:
    """
    Parse RSS/Atom feeds to extract items.
    """
    
    # Standard RSS 2.0 field mappings
    RSS_FIELD_TAGS = {
        "url": ["link", "guid"],
        "title": ["title"],
        "published_at": ["pubDate", "dc:date", "published", "updated"],
        "description": ["description", "content:encoded", "summary"],
    }
    
    # Atom field mappings
    ATOM_FIELD_TAGS = {
        "url": ["link"],  # Atom uses link[@href]
        "title": ["title"],
        "published_at": ["published", "updated"],
        "description": ["summary", "content"],
    }
    
    def __init__(self, parser: str = "lxml-xml"):
        """
        Args:
            parser: BeautifulSoup parser for XML ('lxml-xml' or 'xml')
        """
        self.parser = parser
    
    def parse(
        self,
        xml_content: str,
        field_mapping: Optional[Dict[str, str]] = None,
    ) -> ListParseResult:
        """
        Parse RSS/Atom feed to extract items.
        
        Args:
            xml_content: Raw XML content
            field_mapping: Custom field name -> tag name mapping
            
        Returns:
            ListParseResult with RSSItem objects
        """
        try:
            soup = BeautifulSoup(xml_content, self.parser)
            
            # Detect feed type
            is_atom = soup.find("feed") is not None
            
            # Find items
            if is_atom:
                items = soup.find_all("entry")
                default_mapping = self.ATOM_FIELD_TAGS
            else:
                items = soup.find_all("item")
                default_mapping = self.RSS_FIELD_TAGS
            
            # Merge custom mapping with defaults
            mapping = dict(default_mapping)
            if field_mapping:
                for field, tag in field_mapping.items():
                    mapping[field] = [tag] if isinstance(tag, str) else tag
            
            # Parse each item
            parsed_items = []
            for item in items:
                parsed = self._parse_item(item, mapping, is_atom)
                if parsed and parsed.url:
                    parsed_items.append(parsed)
            
            return ListParseResult(
                success=True,
                links=parsed_items,
                item_count=len(parsed_items),
            )
            
        except Exception as e:
            logger.error(f"RSS parse error: {e}")
            return ListParseResult(
                success=False,
                links=[],
                error=str(e),
            )
    
    def _parse_item(
        self,
        item,
        mapping: Dict[str, List[str]],
        is_atom: bool = False,
    ) -> Optional[RSSItem]:
        """Parse a single RSS/Atom item."""
        try:
            url = None
            title = None
            published_at = None
            description = None
            extra = {}
            
            # Extract URL
            for tag in mapping.get("url", []):
                elem = item.find(tag)
                if elem:
                    if is_atom and tag == "link":
                        # Atom uses link[@href]
                        url = elem.get("href") or elem.get_text(strip=True)
                    else:
                        url = elem.get_text(strip=True)
                    if url:
                        break
            
            if not url:
                return None
            
            # Extract title
            for tag in mapping.get("title", []):
                elem = item.find(tag)
                if elem:
                    title = elem.get_text(strip=True)
                    break
            
            # Extract published date
            for tag in mapping.get("published_at", []):
                elem = item.find(tag)
                if elem:
                    published_at = elem.get_text(strip=True)
                    break
            
            # Extract description
            for tag in mapping.get("description", []):
                elem = item.find(tag)
                if elem:
                    description = elem.get_text(strip=True)
                    break
            
            # Extract any extra fields
            for field, tags in mapping.items():
                if field in ["url", "title", "published_at", "description"]:
                    continue
                for tag in (tags if isinstance(tags, list) else [tags]):
                    elem = item.find(tag)
                    if elem:
                        extra[field] = elem.get_text(strip=True)
                        break
            
            return RSSItem(
                url=url,
                title=title,
                published_at=published_at,
                description=description,
                extra=extra,
            )
            
        except Exception as e:
            logger.debug(f"Item parse error: {e}")
            return None


class ListPageParser:
    """
    Unified parser for list pages (HTML and RSS).
    """
    
    def __init__(self):
        self.html_parser = HTMLListParser()
        self.rss_parser = RSSParser()
    
    def parse_html(
        self,
        html: str,
        link_selector: str,
        page_url: str,
        next_page_selector: Optional[str] = None,
    ) -> ListParseResult:
        """Parse HTML list page."""
        return self.html_parser.parse(
            html=html,
            link_selector=link_selector,
            page_url=page_url,
            next_page_selector=next_page_selector,
        )
    
    def parse_rss(
        self,
        xml_content: str,
        field_mapping: Optional[Dict[str, str]] = None,
    ) -> ListParseResult:
        """Parse RSS/Atom feed."""
        return self.rss_parser.parse(
            xml_content=xml_content,
            field_mapping=field_mapping,
        )
