"""
Content cleaner - removes noise and normalizes article content.
"""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from typing import List, Optional

from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)


# Default noise patterns to remove from content
DEFAULT_STOP_PHRASES = [
    # Indonesian
    r"baca juga[:\s]",
    r"baca selengkapnya",
    r"artikel terkait",
    r"berita terkait",
    r"simak juga",
    r"lihat juga",
    r"ikuti kami",
    r"follow kami",
    r"subscribe",
    r"berlangganan",
    r"disclaimer",
    r"copyright",
    r"hak cipta",
    r"dilarang mengutip",
    r"sumber:",
    r"editor:",
    r"reporter:",
    r"kontributor:",
    # English
    r"read more",
    r"read also",
    r"related articles?",
    r"see also",
    r"follow us",
    r"share this",
    r"advertisement",
    r"sponsored",
    r"promoted content",
]

# Elements that typically contain ads/noise
NOISE_SELECTORS = [
    # Ads
    ".ad", ".ads", ".advertisement", ".advert", "[class*='ad-']", "[id*='ad-']",
    ".google-ad", ".adsense", ".dfp-ad", ".banner-ad",
    # Social
    ".social-share", ".share-buttons", ".social-buttons", ".sharing",
    ".twitter-share", ".facebook-share", ".whatsapp-share",
    # Related content
    ".related", ".related-posts", ".related-articles", ".also-read",
    ".baca-juga", ".artikel-terkait", ".berita-terkait",
    # Comments
    ".comments", ".comment-section", "#comments", ".disqus",
    # Navigation
    ".breadcrumb", ".breadcrumbs", ".pagination", ".nav", ".menu",
    ".tags", ".tag-list", ".categories",
    # Sidebars
    ".sidebar", ".widget", ".aside", "[role='complementary']",
    # Newsletter
    ".newsletter", ".subscribe", ".subscription",
    # Author bio (sometimes too long)
    ".author-bio", ".about-author",
    # Misc noise
    ".promo", ".promotion", ".cta", ".call-to-action",
    ".popup", ".modal", ".overlay",
]


@dataclass
class CleanerConfig:
    """Configuration for content cleaner."""
    remove_selectors: List[str]
    stop_phrases: List[str]
    normalize_whitespace: bool = True
    min_paragraph_length: int = 20
    max_consecutive_newlines: int = 2


class ContentCleaner:
    """
    Clean and normalize article content.
    
    Usage:
        config = CleanerConfig(
            remove_selectors=['.ads', '.related'],
            stop_phrases=['Baca juga', 'Artikel terkait'],
        )
        cleaner = ContentCleaner(config)
        clean_text = cleaner.clean(dirty_text)
    """
    
    def __init__(self, config: Optional[CleanerConfig] = None):
        """
        Args:
            config: Cleaner configuration. If None, uses defaults.
        """
        self.config = config or CleanerConfig(
            remove_selectors=NOISE_SELECTORS.copy(),
            stop_phrases=DEFAULT_STOP_PHRASES.copy(),
        )
        
        # Compile stop phrase patterns
        self._stop_patterns = [
            re.compile(pattern, re.IGNORECASE) 
            for pattern in self.config.stop_phrases
        ]
    
    def clean_html(self, soup: BeautifulSoup) -> BeautifulSoup:
        """
        Remove noise elements from HTML soup.
        
        Args:
            soup: BeautifulSoup object to clean
            
        Returns:
            Cleaned BeautifulSoup object (modified in place)
        """
        # Remove configured selectors
        all_selectors = set(NOISE_SELECTORS) | set(self.config.remove_selectors)
        
        for selector in all_selectors:
            try:
                for elem in soup.select(selector):
                    elem.decompose()
            except Exception:
                # Invalid selector, skip
                continue
        
        return soup
    
    def clean_text(self, text: str) -> str:
        """
        Clean and normalize text content.
        
        Args:
            text: Raw text content
            
        Returns:
            Cleaned text
        """
        if not text:
            return ""
        
        lines = text.split("\n")
        cleaned_lines = []
        
        for line in lines:
            line = line.strip()
            
            # Skip empty lines (will handle consolidation later)
            if not line:
                cleaned_lines.append("")
                continue
            
            # Skip lines matching stop phrases
            if self._matches_stop_phrase(line):
                continue
            
            # Skip very short lines (likely noise)
            if len(line) < self.config.min_paragraph_length:
                # But keep it if it looks like a heading or quote
                if not self._looks_like_heading(line):
                    continue
            
            # Normalize whitespace within line
            if self.config.normalize_whitespace:
                line = self._normalize_whitespace(line)
            
            cleaned_lines.append(line)
        
        # Join and normalize consecutive newlines
        result = "\n".join(cleaned_lines)
        
        if self.config.normalize_whitespace:
            result = self._normalize_newlines(result)
        
        return result.strip()
    
    def _matches_stop_phrase(self, text: str) -> bool:
        """Check if text matches any stop phrase pattern."""
        text_lower = text.lower()
        
        for pattern in self._stop_patterns:
            if pattern.search(text_lower):
                return True
        
        return False
    
    def _looks_like_heading(self, text: str) -> bool:
        """Check if short text looks like a heading."""
        # Headings are typically short but meaningful
        if len(text) < 5:
            return False
        
        # Check for common heading patterns
        if text.endswith(":"):
            return True
        
        # Title case or all caps might be heading
        if text.istitle() or text.isupper():
            return True
        
        # Contains numbers (could be date, section number)
        if re.search(r"\d", text):
            return True
        
        return False
    
    def _normalize_whitespace(self, text: str) -> str:
        """Normalize whitespace within text."""
        # Replace multiple spaces with single space
        text = re.sub(r"[ \t]+", " ", text)
        # Remove spaces before punctuation
        text = re.sub(r"\s+([.,;:!?])", r"\1", text)
        return text.strip()
    
    def _normalize_newlines(self, text: str) -> str:
        """Normalize consecutive newlines."""
        max_nl = self.config.max_consecutive_newlines
        pattern = r"\n{" + str(max_nl + 1) + r",}"
        replacement = "\n" * max_nl
        return re.sub(pattern, replacement, text)
    
    def extract_clean_paragraphs(self, soup: BeautifulSoup) -> List[str]:
        """
        Extract clean paragraphs from HTML.
        
        Args:
            soup: BeautifulSoup object (will be modified)
            
        Returns:
            List of clean paragraph texts
        """
        # Clean HTML first
        self.clean_html(soup)
        
        paragraphs = []
        
        # Extract from paragraph tags
        for p in soup.find_all(["p", "h1", "h2", "h3", "h4", "h5", "h6"]):
            text = p.get_text(strip=True)
            
            if not text or len(text) < 10:
                continue
            
            if self._matches_stop_phrase(text):
                continue
            
            clean = self._normalize_whitespace(text)
            if clean:
                paragraphs.append(clean)
        
        return paragraphs


def create_cleaner_from_config(cleaning_config) -> ContentCleaner:
    """
    Create ContentCleaner from SourceConfig.cleaning configuration.
    
    Args:
        cleaning_config: CleaningConfig from config_schema
        
    Returns:
        Configured ContentCleaner instance
    """
    config = CleanerConfig(
        remove_selectors=list(cleaning_config.remove_selectors),
        stop_phrases=list(cleaning_config.stop_phrases),
        normalize_whitespace=cleaning_config.normalize_whitespace,
    )
    return ContentCleaner(config)
