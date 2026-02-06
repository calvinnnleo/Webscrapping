"""
Keyword-based classifier for article tagging and location detection.
"""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from typing import Dict, List, Optional

logger = logging.getLogger(__name__)


# ==================== Default Keywords ====================

DEFAULT_TAG_KEYWORDS: Dict[str, List[str]] = {
    "Weather": [
        # Indonesian
        "cuaca", "hujan", "banjir", "badai", "angin", "kemarau", "iklim",
        "topan", "gelombang", "tsunami", "gempa", "longsor", "kekeringan",
        "musim", "temperatur", "suhu", "panas", "dingin", "kabut", "petir",
        "bencana alam", "prakiraan cuaca", "bmkg", "peringatan dini",
        # English
        "weather", "rain", "flood", "storm", "wind", "drought", "climate",
        "typhoon", "wave", "tsunami", "earthquake", "landslide",
    ],
    "Industry": [
        # Indonesian
        "industri", "pabrik", "manufaktur", "ekspor", "impor", "produksi",
        "logistik", "pelabuhan", "gudang", "distribusi", "rantai pasok",
        "supply chain", "shipping", "cargo", "kontainer", "bongkar muat",
        "kawasan industri", "zona ekonomi", "kilang", "refinery",
        "smelter", "tambang", "pertambangan", "minerba", "nikel", "batubara",
        "minyak", "gas", "lng", "migas", "petrokimia", "pupuk",
        # English
        "industry", "factory", "manufacturing", "export", "import", "production",
        "logistics", "port", "warehouse", "distribution", "mining",
    ],
    "Policy": [
        # Indonesian
        "kebijakan", "peraturan", "undang-undang", "pemerintah", "regulasi",
        "gubernur", "walikota", "bupati", "presiden", "menteri", "kementerian",
        "dprd", "dpr", "legislatif", "eksekutif", "perda", "perpres",
        "permen", "keputusan", "surat edaran", "instruksi", "moratorium",
        "perizinan", "izin", "oss", "nib", "apbd", "apbn", "anggaran",
        "hukum", "pengadilan", "sidang", "putusan", "vonis", "jaksa",
        # English
        "policy", "regulation", "law", "government", "governor", "mayor",
        "president", "minister", "ministry", "legislation", "permit",
    ],
    "Economy": [
        # Indonesian
        "ekonomi", "inflasi", "harga", "investasi", "saham", "ihsg", "rupiah",
        "pajak", "fiskal", "moneter", "bi", "bank indonesia", "ojk",
        "kredit", "pinjaman", "obligasi", "surat utang", "reksadana",
        "deviden", "laba", "rugi", "pendapatan", "revenue", "profit",
        "pertumbuhan", "gdp", "pdb", "umkm", "usaha", "bisnis",
        "pasar", "perdagangan", "retail", "konsumen", "daya beli",
        "pengangguran", "tenaga kerja", "upah", "gaji", "umr", "ump",
        # English
        "economy", "inflation", "price", "investment", "stock", "tax",
        "fiscal", "monetary", "credit", "loan", "bond", "dividend",
        "profit", "loss", "revenue", "growth", "gdp", "market", "trade",
    ],
}

DEFAULT_LOCATION_KEYWORDS: Dict[str, List[str]] = {
    "Balikpapan": [
        "balikpapan", "kaltim", "kalimantan timur", "east kalimantan",
        "sepinggan", "kariangau", "manggar", "kilang pertamina balikpapan",
        "pelabuhan semayang", "bandara sepinggan",
    ],
    "Makassar": [
        "makassar", "sulsel", "sulawesi selatan", "south sulawesi",
        "ujung pandang", "losari", "pelabuhan makassar", "bandara hasanuddin",
        "kawasan industri makassar", "kima",
    ],
    "Medan": [
        "medan", "sumut", "sumatera utara", "north sumatra",
        "belawan", "pelabuhan belawan", "bandara kualanamu", "kim",
        "kawasan industri medan", "deli serdang",
    ],
}


@dataclass
class ClassificationResult:
    """Result of article classification."""
    tags: List[str] = field(default_factory=list)
    detected_location: Optional[str] = None
    tag_matches: Dict[str, List[str]] = field(default_factory=dict)  # tag -> matched keywords
    location_matches: List[str] = field(default_factory=list)  # matched keywords
    confidence: float = 0.0  # 0-1 based on number of matches
    

class ArticleClassifier:
    """
    Keyword-based classifier for articles.
    
    Detects:
    - Tags: Weather, Industry, Policy/Law/Government, Economy
    - Location: Balikpapan, Makassar, Medan
    
    Usage:
        classifier = ArticleClassifier()
        result = classifier.classify(title="Banjir di Balikpapan", content="...")
        print(result.tags)  # ["Weather"]
        print(result.detected_location)  # "Balikpapan"
    """
    
    VERSION = "1.0"
    
    def __init__(
        self,
        tag_keywords: Optional[Dict[str, List[str]]] = None,
        location_keywords: Optional[Dict[str, List[str]]] = None,
        min_keyword_matches: int = 1,
        case_sensitive: bool = False,
    ):
        """
        Args:
            tag_keywords: Custom tag -> keywords mapping
            location_keywords: Custom location -> keywords mapping
            min_keyword_matches: Minimum keyword matches to assign a tag (default: 1)
            case_sensitive: Whether matching is case-sensitive
        """
        self.tag_keywords = tag_keywords or DEFAULT_TAG_KEYWORDS
        self.location_keywords = location_keywords or DEFAULT_LOCATION_KEYWORDS
        self.min_keyword_matches = min_keyword_matches
        self.case_sensitive = case_sensitive
        
        # Precompile regex patterns for efficiency
        self._tag_patterns: Dict[str, List[re.Pattern]] = {}
        self._location_patterns: Dict[str, List[re.Pattern]] = {}
        self._compile_patterns()
    
    def _compile_patterns(self) -> None:
        """Compile keyword patterns for efficient matching."""
        flags = 0 if self.case_sensitive else re.IGNORECASE
        
        for tag, keywords in self.tag_keywords.items():
            self._tag_patterns[tag] = [
                re.compile(r'\b' + re.escape(kw) + r'\b', flags)
                for kw in keywords
            ]
        
        for location, keywords in self.location_keywords.items():
            self._location_patterns[location] = [
                re.compile(r'\b' + re.escape(kw) + r'\b', flags)
                for kw in keywords
            ]
    
    def classify(
        self,
        title: Optional[str] = None,
        content: Optional[str] = None,
        url: Optional[str] = None,
    ) -> ClassificationResult:
        """
        Classify an article based on title and content.
        
        Args:
            title: Article title
            content: Article content text
            url: Article URL (can contain location hints)
            
        Returns:
            ClassificationResult with detected tags and location
        """
        result = ClassificationResult()
        
        # Combine text for matching
        text_parts = []
        if title:
            # Title has higher weight - add it twice
            text_parts.extend([title, title])
        if content:
            text_parts.append(content)
        if url:
            text_parts.append(url)
        
        combined_text = " ".join(text_parts)
        if not combined_text.strip():
            return result
        
        # Detect tags
        total_matches = 0
        for tag, patterns in self._tag_patterns.items():
            matched_keywords = []
            for i, pattern in enumerate(patterns):
                if pattern.search(combined_text):
                    matched_keywords.append(self.tag_keywords[tag][i])
            
            if len(matched_keywords) >= self.min_keyword_matches:
                result.tags.append(tag)
                result.tag_matches[tag] = matched_keywords
                total_matches += len(matched_keywords)
        
        # Detect location (pick the one with most matches)
        location_scores: Dict[str, int] = {}
        for location, patterns in self._location_patterns.items():
            matched_keywords = []
            for i, pattern in enumerate(patterns):
                if pattern.search(combined_text):
                    matched_keywords.append(self.location_keywords[location][i])
            
            if matched_keywords:
                location_scores[location] = len(matched_keywords)
                if not result.detected_location or len(matched_keywords) > len(result.location_matches):
                    result.detected_location = location
                    result.location_matches = matched_keywords
        
        # Calculate confidence (simple heuristic)
        if result.tags or result.detected_location:
            # More matches = higher confidence, cap at 1.0
            result.confidence = min(1.0, (total_matches + len(result.location_matches)) / 10)
        
        return result
    
    def classify_batch(
        self,
        articles: List[Dict[str, Optional[str]]],
    ) -> List[ClassificationResult]:
        """
        Classify multiple articles.
        
        Args:
            articles: List of dicts with 'title', 'content', 'url' keys
            
        Returns:
            List of ClassificationResult
        """
        return [
            self.classify(
                title=article.get("title"),
                content=article.get("content"),
                url=article.get("url"),
            )
            for article in articles
        ]
    
    def add_tag_keywords(self, tag: str, keywords: List[str]) -> None:
        """Add keywords to an existing or new tag."""
        if tag in self.tag_keywords:
            self.tag_keywords[tag].extend(keywords)
        else:
            self.tag_keywords[tag] = keywords
        self._compile_patterns()
    
    def add_location_keywords(self, location: str, keywords: List[str]) -> None:
        """Add keywords to an existing or new location."""
        if location in self.location_keywords:
            self.location_keywords[location].extend(keywords)
        else:
            self.location_keywords[location] = keywords
        self._compile_patterns()


def create_classifier_from_config(
    tag_keywords: Optional[Dict[str, List[str]]] = None,
    location_keywords: Optional[Dict[str, List[str]]] = None,
    **kwargs,
) -> ArticleClassifier:
    """
    Factory function to create classifier from config.
    
    Args:
        tag_keywords: Custom tag keywords (merged with defaults)
        location_keywords: Custom location keywords (merged with defaults)
        **kwargs: Additional ArticleClassifier options
        
    Returns:
        Configured ArticleClassifier
    """
    # Merge with defaults
    merged_tags = dict(DEFAULT_TAG_KEYWORDS)
    if tag_keywords:
        for tag, kws in tag_keywords.items():
            if tag in merged_tags:
                merged_tags[tag] = list(set(merged_tags[tag] + kws))
            else:
                merged_tags[tag] = kws
    
    merged_locations = dict(DEFAULT_LOCATION_KEYWORDS)
    if location_keywords:
        for loc, kws in location_keywords.items():
            if loc in merged_locations:
                merged_locations[loc] = list(set(merged_locations[loc] + kws))
            else:
                merged_locations[loc] = kws
    
    return ArticleClassifier(
        tag_keywords=merged_tags,
        location_keywords=merged_locations,
        **kwargs,
    )


# Convenience function
def classify_article(
    title: Optional[str] = None,
    content: Optional[str] = None,
    url: Optional[str] = None,
    classifier: Optional[ArticleClassifier] = None,
) -> ClassificationResult:
    """
    Convenience function to classify a single article.
    
    Args:
        title: Article title
        content: Article content
        url: Article URL
        classifier: Optional pre-configured classifier
        
    Returns:
        ClassificationResult
    """
    if classifier is None:
        classifier = ArticleClassifier()
    return classifier.classify(title=title, content=content, url=url)
