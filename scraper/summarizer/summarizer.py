"""
Core summarizer classes - handles the three tiers of summarization.

Optimizations for 1000+ articles:
1. Batch processing: 5-10 articles per LLM call (reduces API calls by 5-10x)
2. Content truncation: title + first 2 sentences (~200 words max per article)
3. Hierarchical aggregation: branch/global use compact JSON, not raw text
4. Parallel-ready: each article batch is independent
5. Checkpoint/resume: marks status as 'processing' before, 'done' after
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Callable, Dict, List, Optional, Tuple

from .llm_providers import LLMProvider, LLMError  # type: ignore
from .prompts import PromptBuilder  # type: ignore

logger = logging.getLogger(__name__)


# ==================== Helpers ====================

def extract_snippet(content_text: Optional[str], max_sentences: int = 2, max_chars: int = 250) -> str:
    """
    Extract first N sentences from article content.

    Strategy: title + 2-3 sentences captures ~80% of newsworthy info
    (inverted pyramid style in journalism). This saves 70-90% of tokens
    compared to sending full article.
    """
    if not content_text:
        return ""

    text = content_text.strip()

    # Split by sentence boundaries
    sentences = re.split(r'(?<=[.!?。])\s+', text)

    # Take first N sentences
    selected = sentences[:max_sentences]  # type: ignore
    snippet = " ".join(selected)

    # Enforce char limit
    if len(snippet) > max_chars:
        snippet = snippet[:max_chars].rsplit(" ", 1)[0] + "..."  # type: ignore

    return snippet


def prepare_article_for_batch(article: Any) -> dict:
    """
    Prepare an article object for batch prompt.

    Extracts minimal fields needed for LLM analysis:
    - id, title, snippet (first 2-3 sentences), tags, location
    """
    # Prioritize clean_text (which contains merged content from clustering)
    source_text = getattr(article, "clean_text", None) or article.content_text
    snippet = extract_snippet(source_text)

    return {
        "id": article.id,
        "title": article.title or "Tanpa Judul",
        "snippet": snippet or (article.title or ""),
        "tags": article.tags or [],
        "location": article.detected_location,
    }


@dataclass
class SummaryStats:
    """Track summarization progress."""
    total: int = 0
    processed: int = 0
    succeeded: int = 0
    failed: int = 0
    skipped: int = 0
    errors: List[str] = field(default_factory=list)

    def log(self):
        logger.info(
            f"Summary stats: {self.succeeded}/{self.total} succeeded, "
            f"{self.failed} failed, {self.skipped} skipped"
        )


# ==================== Article Summarizer ====================

class ArticleSummarizer:
    """
    Tier 1: Per-article summarization.

    Runs every 3 days on articles with summary_status='pending'.
    Uses batch processing to minimize API calls.
    """

    def __init__(
        self,
        llm: LLMProvider,
        batch_size: int = 5,
    ):
        """
        Args:
            llm: LLM provider instance
            batch_size: Articles per LLM call (5-10 recommended)
                - 5 for Gemini free tier (larger context but slower)
                - 10 for Grok (faster, shorter context)
        """
        self.llm = llm
        self.batch_size = batch_size
        self.prompt = PromptBuilder()

    def summarize_single(self, article: Any) -> Dict[str, Any]:
        """
        Summarize a single article.

        Used as fallback when batch fails, or for high-importance articles.
        """
        source_text = getattr(article, "clean_text", None) or article.content_text
        snippet = extract_snippet(source_text)

        prompt = self.prompt.article(
            title=article.title or "Tanpa Judul",
            content_snippet=snippet or (article.title or ""),
            tags=article.tags,
            detected_location=article.detected_location,
        )

        result = self.llm.generate_json(prompt, self.prompt.system())
        return result

    def summarize_batch(self, articles: List[Any]) -> List[Tuple[int, Dict[str, Any]]]:
        """
        Summarize a batch of articles in a single LLM call.

        Returns:
            List of (article_id, summary_json) tuples
        """
        if not articles:
            return []

        # Prepare compact representations
        batch_data = [prepare_article_for_batch(a) for a in articles]

        prompt = self.prompt.batch_articles(batch_data)
        result = self.llm.generate_json(prompt, self.prompt.system())

        # Parse results — handle both dict and direct list output
        if isinstance(result, dict):
            results_list = result.get("results", [])
        elif isinstance(result, list):
            results_list = result
        else:
            logger.warning(f"Unexpected LLM response type: {type(result)}")
            results_list = []

        output = []
        for item in results_list:
            if isinstance(item, dict):
                article_id = item.pop("article_id", None)
                if article_id is not None:
                    output.append((article_id, item))

        return output

    def process_articles(
        self,
        articles: List[Any],
        on_success: Optional[Callable] = None,
        on_failure: Optional[Callable] = None,
    ) -> SummaryStats:
        """
        Process a list of articles with batching.

        Args:
            articles: List of Article objects to summarize
            on_success: Callback(article_id, summary_json) on success
            on_failure: Callback(article_id, error_message) on failure

        Returns:
            SummaryStats with processing results
        """
        stats = SummaryStats(total=len(articles))

        # Process in batches
        for i in range(0, len(articles), self.batch_size):
            batch = articles[i:i + self.batch_size]  # type: ignore
            batch_num = (i // self.batch_size) + 1
            total_batches = (len(articles) + self.batch_size - 1) // self.batch_size

            logger.info(f"Processing batch {batch_num}/{total_batches} ({len(batch)} articles)")

            try:
                results = self.summarize_batch(batch)
                stats.processed += len(batch)

                # Map results by ID for lookup
                results_map = {aid: sj for aid, sj in results}

                for article in batch:
                    if article.id in results_map:
                        summary_json = results_map[article.id]
                        stats.succeeded += 1
                        if on_success:
                            on_success(article.id, summary_json)  # type: ignore
                    else:
                        # Batch didn't include this article → single fallback
                        logger.warning(f"Article {article.id} missing from batch result, trying single")
                        try:
                            summary_json = self.summarize_single(article)
                            stats.succeeded += 1
                            if on_success:
                                on_success(article.id, summary_json)  # type: ignore
                        except Exception as e:
                            error_msg = f"Single fallback failed: {str(e)}"
                            stats.failed += 1
                            stats.errors.append(f"Article {article.id}: {error_msg}")
                            logger.error(f"Article {article.id} summary failed: {e}")
                            if on_failure:
                                on_failure(article.id, error_msg)  # type: ignore

            except LLMError as e:
                # Batch failed → try each article individually
                logger.warning(f"Batch {batch_num} failed ({e}), falling back to single mode")
                for article in batch:
                    stats.processed += 1
                    try:
                        summary_json = self.summarize_single(article)
                        stats.succeeded += 1
                        if on_success:
                            on_success(article.id, summary_json)  # type: ignore
                    except Exception as single_err:
                        error_msg = str(single_err)
                        stats.failed += 1
                        stats.errors.append(f"Article {article.id}: {error_msg}")
                        logger.error(f"Article {article.id} summary failed: {single_err}")
                        if on_failure:
                            on_failure(article.id, error_msg)  # type: ignore

            except Exception as e:
                logger.error(f"Batch {batch_num} unexpected error: {e}")
                stats.failed += len(batch)
                stats.errors.append(f"Batch {batch_num}: {str(e)}")
                for article in batch:
                    if on_failure:
                        on_failure(article.id, str(e))  # type: ignore

        stats.log()
        return stats


# ==================== Branch Summarizer ====================

class BranchSummarizer:
    """
    Tier 2: Per-branch weekly summary.

    Aggregates article-level summaries (JSONB) into a branch overview.
    Input is compact JSON, not raw article text → very token-efficient.
    """

    def __init__(self, llm: LLMProvider):
        self.llm = llm
        self.prompt = PromptBuilder()

    def summarize(
        self,
        branch_name: str,
        period_start: datetime,
        period_end: datetime,
        article_summaries: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """
        Generate branch-level weekly summary.

        Args:
            branch_name: e.g. "Balikpapan"
            period_start, period_end: Week period
            article_summaries: List of article summary JSONBs

        Returns:
            Branch summary JSON
        """
        if not article_summaries:
            return self._empty_branch_summary(branch_name, period_start, period_end)

        period_label = f"{period_start.strftime('%d %B %Y')} - {period_end.strftime('%d %B %Y')}"

        prompt = self.prompt.branch_summary(
            branch_name=branch_name,
            period_label=period_label,
            article_summaries=article_summaries,
        )

        result = self.llm.generate_json(prompt, self.prompt.system())

        # Ensure required fields
        result.setdefault("branch", branch_name)
        result.setdefault("period", period_label)
        result.setdefault("total_articles", len(article_summaries))
        result.setdefault("high_relevance_count",
            sum(1 for s in article_summaries
                if s.get("spil_score", 0) >= 0.6))

        return result

    def _empty_branch_summary(
        self, branch_name: str, period_start: datetime, period_end: datetime
    ) -> Dict[str, Any]:
        """Return empty summary when no articles available."""
        period_label = f"{period_start.strftime('%d %B %Y')} - {period_end.strftime('%d %B %Y')}"
        return {
            "branch": branch_name,
            "period": period_label,
            "executive_summary": f"Tidak ada artikel baru untuk cabang {branch_name} pada periode ini.",
            "total_articles": 0,
            "high_relevance_count": 0,
            "top_opportunities": [],
            "risk_alerts": [],
            "key_trends": [],
            "top_entities": {"companies": [], "locations": []},
            "action_items": [],
            "tags": [],
        }


# ==================== Global Summarizer ====================

class GlobalSummarizer:
    """
    Tier 3: Cross-branch global weekly summary.

    Aggregates branch-level summaries into a strategic overview.
    Most token-efficient tier since input is already highly compressed.
    """

    def __init__(self, llm: LLMProvider):
        self.llm = llm
        self.prompt = PromptBuilder()

    def summarize(
        self,
        period_start: datetime,
        period_end: datetime,
        branch_summaries: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """
        Generate global weekly summary from branch summaries.

        Args:
            period_start, period_end: Week period
            branch_summaries: List of branch summary JSONBs

        Returns:
            Global summary JSON
        """
        if not branch_summaries:
            return self._empty_global_summary(period_start, period_end)

        period_label = f"{period_start.strftime('%d %B %Y')} - {period_end.strftime('%d %B %Y')}"

        prompt = self.prompt.global_summary(
            period_label=period_label,
            branch_summaries=branch_summaries,
        )

        result = self.llm.generate_json(prompt, self.prompt.system())

        # Ensure required fields
        result.setdefault("period", period_label)
        result.setdefault("total_branches", len(branch_summaries))
        result.setdefault("total_articles",
            sum(bs.get("total_articles", 0) for bs in branch_summaries))

        return result

    def _empty_global_summary(
        self, period_start: datetime, period_end: datetime
    ) -> Dict[str, Any]:
        """Return empty summary when no branch summaries available."""
        period_label = f"{period_start.strftime('%d %B %Y')} - {period_end.strftime('%d %B %Y')}"
        return {
            "period": period_label,
            "executive_summary": "Tidak ada data cabang untuk periode ini.",
            "total_branches": 0,
            "total_articles": 0,
            "highlights": [],
            "cross_branch_opportunities": [],
            "strategic_risks": [],
            "industry_trends": [],
            "recommended_actions": [],
            "tags": [],
        }
