"""
Content pre-digest for LLM processing.
Reduces token usage by extracting only the most relevant parts of articles.
"""

import re
from typing import Optional


def clean_text(text: str) -> str:
    """Remove extra whitespace and normalize text."""
    if not text:
        return ""
    # Remove HTML tags if any
    text = re.sub(r'<[^>]+>', '', text)
    # Normalize whitespace
    text = re.sub(r'\s+', ' ', text)
    return text.strip()


def extract_paragraphs(content: str, max_paragraphs: int = 4) -> list[str]:
    """
    Extract paragraphs from content.
    News articles typically use inverted pyramid - most important info first.
    """
    if not content:
        return []
    
    # Split by double newlines or single newlines
    paragraphs = re.split(r'\n\n+|\n', content)
    
    # Clean and filter empty paragraphs
    paragraphs = [clean_text(p) for p in paragraphs if clean_text(p)]
    
    # Filter very short paragraphs (likely captions or noise)
    paragraphs = [p for p in paragraphs if len(p) > 50]
    
    return paragraphs[:max_paragraphs]


def pre_digest(
    title: str,
    content: str,
    max_chars: int = 1500,
    max_paragraphs: int = 4
) -> str:
    """
    Create a pre-digested version of an article for LLM processing.
    
    Strategy (inverted pyramid):
    - Include full title
    - Include first 3-4 paragraphs (lead + core info)
    - Limit total characters to reduce token usage
    
    Args:
        title: Article title
        content: Full article content
        max_chars: Maximum characters for the digest
        max_paragraphs: Maximum paragraphs to include
        
    Returns:
        Pre-digested content string
    """
    title = clean_text(title) if title else ""
    content = clean_text(content) if content else ""
    
    if not content:
        return title
    
    # Extract lead paragraphs
    paragraphs = extract_paragraphs(content, max_paragraphs)
    
    # Build digest
    digest_parts = []
    current_length = len(title)
    
    for para in paragraphs:
        if current_length + len(para) + 2 > max_chars:  # +2 for newlines
            # Add partial paragraph if we have space
            remaining = max_chars - current_length - 5  # -5 for "..."
            if remaining > 100:
                digest_parts.append(para[:remaining] + "...")
            break
        digest_parts.append(para)
        current_length += len(para) + 2
    
    # Combine: title is handled separately by caller
    return "\n\n".join(digest_parts) if digest_parts else content[:max_chars]


def compute_content_hash(url: str, title: str, content: str) -> str:
    """
    Compute a hash for content deduplication.
    Uses URL + title + first 1000 chars of content.
    """
    import hashlib
    
    # Normalize inputs
    url = (url or "").strip().lower()
    title = clean_text(title or "").lower()
    content_start = clean_text(content or "")[:1000].lower()
    
    # Create hash
    combined = f"{url}|{title}|{content_start}"
    return hashlib.sha256(combined.encode('utf-8')).hexdigest()[:32]
