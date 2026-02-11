"""
Article classifier using LLM with caching and pre-digest.
"""

import json
import re
from .llm_client import call_llm, get_last_model_used, passes_quality_gate, QuotaExhaustedError
from .prompts import relevance_prompt
from .content_digest import pre_digest, compute_content_hash
from .llm_cache import get_cached_result, save_cached_result


def extract_json(text: str) -> str:
    """
    Extract JSON from text, handling markdown fences and surrounding text.
    """
    text = text.strip()
    
    # Try to find JSON block in markdown
    match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if match:
        return match.group(1)
            
    # Try to find just braces
    match = re.search(r"(\{.*\})", text, re.DOTALL)
    if match:
        return match.group(1)
        
    return text

def classify_article(
    title: str, 
    content: str, 
    location: str,
    url: str = None,
    use_cache: bool = True
) -> dict:
    """
    Classify an article using LLM with caching and pre-digest.
    """
    # Check cache first
    if use_cache:
        content_hash = compute_content_hash(url or "", title, content)
        cached = get_cached_result(content_hash)
        if cached:
            return cached
    
    # Pre-digest content to reduce tokens
    # Pass empty title so we don't reserve space for it, and don't include it in prompt
    digested_content = pre_digest("", content, max_chars=1500, max_paragraphs=4)
    
    # Build prompt (title removed)
    prompt = relevance_prompt(digested_content, location)
    
    raw = ""
    try:
        raw = call_llm(prompt)
        cleaned = extract_json(raw)
        result = json.loads(cleaned)
        result["model"] = get_last_model_used()
        
        # Ensure summary exists
        if "summary" not in result or not result["summary"]:
            result["summary"] = "No summary provided by LLM."
            
        # Check quality gate
        summary = result.get("summary", "")
        if not passes_quality_gate(result, summary):
            result["_quality_warning"] = True
        
        # Cache the result
        if use_cache:
            save_cached_result(content_hash, result, result.get("model"))
        
        return result
        
    except json.JSONDecodeError as e:
        # Fallback: use raw output as summary if it looks like text
        fallback_summary = f"[Error parsing JSON] Raw output: {raw[:200]}..."
        result = {
            "is_relevant": False,
            "relevance_score": 0.0,
            "summary": fallback_summary,
            "raw": raw,
            "error": str(e),
            "model": get_last_model_used()
        }
        return result
        
    except QuotaExhaustedError:
        # Re-raise to stop the worker
        raise

    except Exception as e:
        # Don't cache errors
        return {
            "is_relevant": None,
            "relevance_score": None,
            "summary": f"Error processing: {str(e)}",
            "error": str(e),
            "model": get_last_model_used()
        }
