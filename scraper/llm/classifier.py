"""
Article classifier using LLM with caching and pre-digest.
"""

import json
import re
from .llm_client import call_llm, get_last_model_used, passes_quality_gate
from .prompts import relevance_prompt
from .content_digest import pre_digest, compute_content_hash
from .llm_cache import get_cached_result, save_cached_result


def extract_json(text: str) -> str:
    """Remove markdown code fences if present."""
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?", "", text)
        text = re.sub(r"```$", "", text)
    return text.strip()


def classify_article(
    title: str, 
    content: str, 
    location: str,
    url: str = None,
    use_cache: bool = True
) -> dict:
    """
    Classify an article using LLM with caching and pre-digest.
    
    Args:
        title: Article title
        content: Article content (will be pre-digested)
        location: Detected location
        url: Article URL (for cache key)
        use_cache: Whether to use caching
        
    Returns:
        Classification result dict
    """
    # Check cache first
    if use_cache:
        content_hash = compute_content_hash(url or "", title, content)
        cached = get_cached_result(content_hash)
        if cached:
            return cached
    
    # Pre-digest content to reduce tokens
    digested_content = pre_digest(title, content, max_chars=1500, max_paragraphs=4)
    
    # Build prompt
    prompt = relevance_prompt(title, digested_content, location)
    
    # Call LLM
    try:
        raw = call_llm(prompt)
        cleaned = extract_json(raw)
        result = json.loads(cleaned)
        result["model"] = get_last_model_used()
        
        # Check quality gate
        summary = result.get("summary", "")
        if not passes_quality_gate(result, summary):
            result["_quality_warning"] = True
        
        # Cache the result
        if use_cache:
            save_cached_result(content_hash, result, result.get("model"))
        
        return result
        
    except json.JSONDecodeError as e:
        result = {
            "is_relevant": False,
            "relevance_score": 0.0,
            "raw": raw if 'raw' in dir() else "",
            "error": str(e),
            "model": get_last_model_used()
        }
        return result
    except Exception as e:
        # Don't cache errors
        return {
            "is_relevant": None,
            "relevance_score": None,
            "error": str(e),
            "model": get_last_model_used()
        }
