"""
Summary Pipeline - orchestrates the 3-tier summarization workflow.

Integrates:
- ArticleRepository (fetch pending articles, save summaries)
- SummaryRepository (branch & global summaries)
- LLM providers (Gemini / Grok)
- Three-tier summarizer classes

Schedule:
- Article summaries: every 3 days (with scraping)
- Branch summaries: weekly
- Global summaries: weekly (after branch summaries)
"""

from __future__ import annotations

import logging
import sys
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from pathlib import Path
from typing import List, Optional

# Add parent paths for imports
sys.path.insert(0, str(Path(__file__).parent.parent))
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from .llm_providers import get_provider
from .summarizer import ArticleSummarizer, BranchSummarizer, GlobalSummarizer, SummaryStats

logger = logging.getLogger(__name__)


@dataclass
class SummaryPipelineConfig:
    """Configuration for the summary pipeline."""

    # Database
    database_url: str

    # LLM Settings
    llm_provider: str = "gemini"  # "gemini" or "groq"
    llm_api_key: Optional[str] = None  # reads from env if not set
    llm_model: Optional[str] = None  # uses provider default if not set

    # Batching
    article_batch_size: int = 15  # articles per LLM call (increased to amortize system prompt cost)
    article_fetch_limit: int = 400  # max articles per run (increased for clustering scope)

    # Periods
    article_period_days: int = 1  # summarize articles every N days
    branch_period_days: int = 7  # branch summary period (weekly)
    global_period_days: int = 7  # global summary period (weekly)

    # Temperature
    temperature: float = 0.3  # low for factual summarization

    # Limits
    max_retries_per_article: int = 2
    requests_per_minute: int = 10  # rate limit (lowered from 15 to avoid errors)

    # Feature flags
    run_article_summaries: bool = True
    run_branch_summaries: bool = True
    run_global_summaries: bool = True


@dataclass
class PipelineResult:
    """Results of a summary pipeline run."""
    run_id: str = ""
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None

    # Article-level stats
    article_stats: Optional[SummaryStats] = None

    # Branch-level stats
    branches_processed: int = 0
    branches_succeeded: int = 0
    branches_failed: int = 0

    # Global-level stats
    global_summary_done: bool = False

    errors: List[str] = field(default_factory=list)

    @property
    def duration_seconds(self) -> float:
        if self.started_at and self.finished_at:
            return (self.finished_at - self.started_at).total_seconds()
        return 0

    def log_summary(self):
        logger.info("=" * 60)
        logger.info(f"Summary Pipeline Results (run_id={self.run_id})")
        logger.info(f"Duration: {self.duration_seconds:.1f}s")
        if self.article_stats:
            logger.info(
                f"Articles: {self.article_stats.succeeded}/{self.article_stats.total} success, "
                f"{self.article_stats.failed} failed"
            )
        logger.info(
            f"Branches: {self.branches_succeeded}/{self.branches_processed} success"
        )
        logger.info(f"Global: {'Done' if self.global_summary_done else 'Not done'}")
        if self.errors:
            logger.warning(f"Errors ({len(self.errors)}):")
            for err in self.errors[:10]:
                logger.warning(f"  - {err}")
        logger.info("=" * 60)


class SummaryPipeline:
    """
    Main orchestrator for the 3-tier summarization workflow.

    Usage:
        config = SummaryPipelineConfig(
            database_url="postgresql://...",
            llm_provider="gemini",
        )
        pipeline = SummaryPipeline(config)

        # Run all tiers
        result = pipeline.run_all()

        # Or run individual tiers
        pipeline.run_article_summaries()
        pipeline.run_branch_summaries()
        pipeline.run_global_summary()
    """

    def __init__(self, config: SummaryPipelineConfig):
        self.config = config

        # Initialize LLM provider
        self.llm = get_provider(
            provider_name=config.llm_provider,
            api_key=config.llm_api_key,
            model=config.llm_model,
            temperature=config.temperature,
            requests_per_minute=config.requests_per_minute,
        )

        # Initialize summarizers
        self.article_summarizer = ArticleSummarizer(
            llm=self.llm,
            batch_size=config.article_batch_size,
        )
        self.branch_summarizer = BranchSummarizer(llm=self.llm)
        self.global_summarizer = GlobalSummarizer(llm=self.llm)

        # Lazy-load repositories
        self._article_repo = None
        self._summary_repo = None

    @property
    def article_repo(self):
        if self._article_repo is None:
            from backend.app.repository import ArticleRepository
            self._article_repo = ArticleRepository(self.config.database_url)
        return self._article_repo

    @property
    def summary_repo(self):
        if self._summary_repo is None:
            from backend.app.repository import SummaryRepository
            self._summary_repo = SummaryRepository(self.config.database_url)
        return self._summary_repo

    def run_all(self) -> PipelineResult:
        """
        Run the complete 3-tier summarization pipeline.

        Order:
        1. Article summaries (processes pending articles)
        2. Branch summaries (aggregates article summaries)
        3. Global summary (aggregates branch summaries)
        """
        result = PipelineResult(
            run_id=f"sum_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}",
            started_at=datetime.utcnow(),
        )

        logger.info(f"Starting summary pipeline run: {result.run_id}")
        logger.info(f"LLM Provider: {self.llm.model_name}")

        # Tier 1: Article summaries
        if self.config.run_article_summaries:
            try:
                result.article_stats = self.run_article_summaries(run_id=result.run_id)
            except Exception as e:
                error_msg = f"Article summaries failed: {str(e)}"
                logger.error(error_msg)
                result.errors.append(error_msg)

        # Tier 2: Branch summaries
        if self.config.run_branch_summaries:
            try:
                b_success, b_fail = self.run_branch_summaries()
                result.branches_processed = b_success + b_fail
                result.branches_succeeded = b_success
                result.branches_failed = b_fail
            except Exception as e:
                error_msg = f"Branch summaries failed: {str(e)}"
                logger.error(error_msg)
                result.errors.append(error_msg)

        # Tier 3: Global summary
        if self.config.run_global_summaries:
            try:
                result.global_summary_done = self.run_global_summary()
            except Exception as e:
                error_msg = f"Global summary failed: {str(e)}"
                logger.error(error_msg)
                result.errors.append(error_msg)

        result.finished_at = datetime.utcnow()
        result.log_summary()
        return result

    # ==================== Tier 1: Article Summaries ====================

    def run_article_summaries(self, run_id: Optional[str] = None) -> SummaryStats:
        """
        Summarize all pending articles.

        Fetches articles with summary_status='pending' and scrape_status='done',
        processes them in batches, and saves results back to DB.
        """
        from backend.app.models import SummaryStatus
        from sqlalchemy import create_engine, text

        logger.info("=" * 40)
        logger.info(f"Tier 1: Article Summaries | Run: {run_id}")
        logger.info("=" * 40)

        run_id = run_id or f"sum_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}"

        # Fetch pending articles
        articles = self.article_repo.get_pending_summary_articles(
            limit=self.config.article_fetch_limit,
        )

        if not articles:
            logger.info("No pending articles to summarize")
            return SummaryStats()

        logger.info(f"Found {len(articles)} pending articles")

        # ---- SEMANTIC PRE-FILTERING ----
        try:
            from sentence_transformers import SentenceTransformer
            from sklearn.metrics.pairwise import cosine_similarity
            import numpy as np

            logger.info("Initializing vector embeddings for semantic pre-filtering...")
            # Use identical lightweight fast model
            model = SentenceTransformer('all-MiniLM-L6-v2')
            
            # SPIL reference vector
            spil_text = "logistik pelayaran pelabuhan kargo laut kapal kontainer transportasi barang ekspor impor rantai pasok maritim bisnis"
            spil_vector = model.encode([spil_text])[0]
            
            filtered_articles = []
            skipped_count = 0
            
            for article in articles:
                # Combine title and snippet
                from .summarizer import extract_snippet
                snippet = extract_snippet(article.content_text)
                title = article.title or ""
                article_text = f"{title}. {snippet}"
                
                # Compute similarity
                article_vector = model.encode([article_text])[0]
                similarity = cosine_similarity([spil_vector], [article_vector])[0][0]
                
                if similarity < 0.30:  # Threshold 0.30: conservative starting point
                    logger.debug(f"Skipping article {article.id} - low relevance (score: {similarity:.2f})")
                    self.article_repo.mark_article_summary_status(
                        article.id, SummaryStatus.SKIPPED_IRRELEVANT
                    )
                    skipped_count += 1
                else:
                    filtered_articles.append(article)
                    
            logger.info(f"Vector filter skipped {skipped_count} articles. {len(filtered_articles)} remaining for LLM analysis.")
            articles = filtered_articles
            
        except ImportError:
            logger.warning("sentence-transformers not installed. Skipping semantic pre-filtering.")
        except Exception as e:
            logger.warning(f"Semantic pre-filtering failed, falling back to full process: {e}")

        # Create a DB engine for token/log writes and clustering persistence
        _engine = create_engine(self.config.database_url, pool_pre_ping=True)

        # ---- TOPIC CLUSTERING & SMART MERGE (TF-IDF) ----
        try:
            from sklearn.feature_extraction.text import TfidfVectorizer
            from sklearn.metrics.pairwise import cosine_similarity
            
            logger.info("Starting TF-IDF Topic Clustering for duplicate detection...")
            
            # We cluster per-branch to avoid merging articles across branches
            branch_clusters = {}
            for art in articles:
                b_id = getattr(art, "branch_id", "GLOBAL")
                if b_id not in branch_clusters:
                    branch_clusters[b_id] = []
                branch_clusters[b_id].append(art)
                
            merged_articles = []
            clustered_skipped_count = 0
            
            # Helper to get dict from JSONB cleanly
            def _get_related(art):
                if getattr(art, "related_sources", None) is None:
                    return []
                # Handle possible dict wrapped list
                if isinstance(art.related_sources, dict) and "sources" in art.related_sources:
                    return art.related_sources["sources"]
                if isinstance(art.related_sources, list):
                    return art.related_sources
                return []
                
            logger.info(f"TF-IDF Pre-check: Total Articles = {len(articles)}, Branches = {len(branch_clusters)}")
                
            for b_id, branch_arts in branch_clusters.items():
                if len(branch_arts) <= 1:
                    merged_articles.extend(branch_arts)
                    continue
                    
                # Extract titles for TF-IDF
                titles = [a.title or "No Title" for a in branch_arts]
                
                # Build TF-IDF matrix
                try:
                    vectorizer = TfidfVectorizer(stop_words=None, max_features=5000)
                    tfidf_matrix = vectorizer.fit_transform(titles)
                    
                    # Compute Cosine Similarity between all titles
                    similarity_matrix = cosine_similarity(tfidf_matrix)
                except ValueError as e:
                    # Graceful fallback if titles only contain punctuation/ignored characters
                    logger.warning(f"TF-IDF Vectorization failed (empty vocabulary) for branch {b_id}. Passing articles as standalone.")
                    merged_articles.extend(branch_arts)
                    continue
                
                # Group clusters
                visited = set()
                clusters = []
                
                for i in range(len(branch_arts)):
                    if i in visited:
                        continue
                    
                    # Start a new cluster with this article
                    current_cluster = [i]
                    visited.add(i)
                    
                    # Find similar articles
                    for j in range(i + 1, len(branch_arts)):
                        score = similarity_matrix[i][j]
                        if j not in visited and score > 0.45:  # Tuned threshold down from 0.65 for Indonesian text overlap
                            current_cluster.append(j)
                            visited.add(j)
                            
                    clusters.append(current_cluster)
                
                # Process clusters
                for cluster_indices in clusters:
                    main_idx = cluster_indices[0]
                    main_article = branch_arts[main_idx]
                    
                    related = _get_related(main_article)
                    
                    if len(cluster_indices) > 1:
                        logger.info(f"Cluster found: {len(cluster_indices)} articles like '{main_article.title[:40]}'")
                        
                        # Merge content
                        merged_text = main_article.clean_text or ""
                        
                        for idx in cluster_indices[1:]:
                            dup_art = branch_arts[idx]
                            
                            # Append to related sources
                            related.append({
                                "id": dup_art.id,
                                "url": dup_art.url,
                                "title": dup_art.title,
                                "source_name": dup_art.source.name if dup_art.source else "Unknown",
                            })
                            
                            # Concatenate text carefully
                            merged_text += f"\n\n--- DILAPORKAN JUGA OLEH SUMBER: {dup_art.source.name if dup_art.source else 'Lainnya'} ---\n"
                            merged_text += dup_art.clean_text or ""
                            
                            # Mark duplicate as SKIPPED_CLUSTERED
                            self.article_repo.mark_article_summary_status(
                                dup_art.id, SummaryStatus.SKIPPED_CLUSTERED
                            )
                            clustered_skipped_count += 1
                            
                        # Update main article
                        main_article.clean_text = merged_text
                        main_article.related_sources = {"sources": related}
                        # Save the updated related_sources right away so it persists even if the LLM crashes
                        # Assuming article_repo has an update session method
                        try:
                            with _engine.connect() as conn:
                                from sqlalchemy import text
                                import json
                                conn.execute(
                                    text("UPDATE articles SET related_sources = :rs WHERE id = :aid"),
                                    {"rs": json.dumps({"sources": related}), "aid": main_article.id}
                                )
                                conn.commit()
                        except Exception as ee:
                            logger.error(f"Failed to save related_sources: {ee}")
                            
                    merged_articles.append(main_article)
            
            logger.info(f"Per-branch clustering finished: {clustered_skipped_count} identical articles skipped. {len(merged_articles)} independent topics remaining.")
            articles = merged_articles

            # ---- CROSS-BRANCH CLUSTERING ----
            # Find articles with similar titles across DIFFERENT branches and link them
            if len(articles) > 1 and len(branch_clusters) > 1:
                logger.info("Starting CROSS-BRANCH TF-IDF clustering...")
                cross_titles = [a.title or "No Title" for a in articles]
                cross_branch_ids = [getattr(a, "branch_id", "GLOBAL") for a in articles]

                try:
                    xb_vectorizer = TfidfVectorizer(stop_words=None, max_features=5000)
                    xb_matrix = xb_vectorizer.fit_transform(cross_titles)
                    xb_sim = cosine_similarity(xb_matrix)

                    xb_visited = set()
                    cross_linked = 0
                    final_articles = []

                    for i in range(len(articles)):
                        if i in xb_visited:
                            continue

                        xb_visited.add(i)
                        main_art = articles[i]
                        main_branch = cross_branch_ids[i]

                        # Find similar articles from OTHER branches
                        cross_matches = []
                        for j in range(i + 1, len(articles)):
                            if j in xb_visited:
                                continue
                            if cross_branch_ids[j] == main_branch:
                                continue  # skip same branch (already handled)
                            if xb_sim[i][j] > 0.50:  # cross-branch threshold
                                cross_matches.append(j)
                                xb_visited.add(j)

                        if cross_matches:
                            related = _get_related(main_art)
                            merged_text = main_art.clean_text or ""

                            for idx in cross_matches:
                                dup_art = articles[idx]
                                related.append({
                                    "id": dup_art.id,
                                    "url": dup_art.url,
                                    "title": dup_art.title,
                                    "source_name": dup_art.source.name if dup_art.source else "Unknown",
                                    "branch": getattr(dup_art, "branch_id", "?"),
                                })
                                merged_text += f"\n\n--- CABANG: {getattr(dup_art, 'branch_id', '?')} | SUMBER: {dup_art.source.name if dup_art.source else 'Lainnya'} ---\n"
                                merged_text += dup_art.clean_text or ""

                                # Mark as clustered
                                self.article_repo.mark_article_summary_status(
                                    dup_art.id, SummaryStatus.SKIPPED_CLUSTERED
                                )
                                cross_linked += 1

                            main_art.clean_text = merged_text
                            main_art.related_sources = {"sources": related}
                            try:
                                with _engine.connect() as conn:
                                    conn.execute(
                                        text("UPDATE articles SET related_sources = :rs WHERE id = :aid"),
                                        {"rs": json.dumps({"sources": related}), "aid": main_art.id}
                                    )
                                    conn.commit()
                            except Exception as ee:
                                logger.error(f"Failed to save cross-branch related_sources: {ee}")

                            logger.info(f"Cross-branch cluster: '{main_art.title[:40]}' linked with {len(cross_matches)} articles from other branches")

                        final_articles.append(main_art)

                    logger.info(f"Cross-branch clustering done: {cross_linked} articles merged. {len(final_articles)} remaining.")
                    articles = final_articles

                except ValueError:
                    logger.warning("Cross-branch TF-IDF failed (empty vocabulary). Skipping.")
                except Exception as e:
                    logger.warning(f"Cross-branch clustering failed: {e}")

        except ImportError:
            logger.warning("scikit-learn not installed. Skipping TF-IDF clustering.")
        except Exception as e:
            logger.warning(f"TF-IDF Clustering failed: {e}")

        if not articles:
            logger.info("No articles left after clustering.")
            return SummaryStats()

        # Mark remaining as 'processing'
        for article in articles:
            self.article_repo.mark_article_summary_status(
                article.id, SummaryStatus.PROCESSING
            )

        # ---- QUOTA GUARD ----
        import os
        LLM_TOKEN_LIMIT = int(os.getenv("LLM_TOKEN_LIMIT", "100000"))
        LLM_CYCLE_DAYS = int(os.getenv("LLM_CYCLE_DAYS", "1"))

        # Check how many tokens have already been used in the current cycle
        cycle_start = datetime.utcnow() - timedelta(days=LLM_CYCLE_DAYS)
        _cycle_used = 0
        try:
            with _engine.connect() as conn:
                conn.execute(text("""
                    CREATE TABLE IF NOT EXISTS llm_usage (
                        id SERIAL PRIMARY KEY,
                        article_id INTEGER,
                        prompt_tokens INTEGER NOT NULL DEFAULT 0,
                        completion_tokens INTEGER NOT NULL DEFAULT 0,
                        total_tokens INTEGER NOT NULL DEFAULT 0,
                        model_name VARCHAR(100),
                        created_at TIMESTAMP DEFAULT NOW()
                    )
                """))
                conn.commit()
                row = conn.execute(
                    text("SELECT COALESCE(SUM(total_tokens), 0) FROM llm_usage WHERE created_at >= :cs"),
                    {"cs": cycle_start},
                ).fetchone()
                _cycle_used = row[0] if row else 0
        except Exception as e:
            logger.warning(f"Could not read cycle usage: {e}")

        _tokens_this_run = 0  # accumulator for this run
        _quota_exceeded = False
        _last_batch_tokens = 0  # Total tokens from last batch API call
        _last_batch_size = 1    # Number of articles in last batch (for per-article display)

        logger.info(f"Token quota: {_cycle_used}/{LLM_TOKEN_LIMIT} used in current cycle ({LLM_CYCLE_DAYS}d)")

        if _cycle_used >= LLM_TOKEN_LIMIT:
            logger.warning("⚠️  Token quota already exceeded! Skipping summarization.")
            # Log to dashboard
            _log_activity(
                0,
                "LLM Quota Exceeded (Skip)",
                "error",
                f"Kuota harian ({LLM_TOKEN_LIMIT}) sudah habis. Silakan coba kembali besok atau naikkan limit.",
                stage="llm_quota"
            )
            # Revert articles back to pending
            for article in articles:
                self.article_repo.mark_article_summary_status(
                    article.id, SummaryStatus.PENDING
                )
            _engine.dispose()
            return SummaryStats(total=len(articles), skipped=len(articles))

        def _log_token_usage(article_id: int):
            """Write token usage from the last LLM call to the llm_usage table.
            Returns the tokens logged (>0 for first article in batch, 0 for rest)."""
            nonlocal _tokens_this_run, _quota_exceeded, _last_batch_tokens
            try:
                usage = getattr(self.llm, "last_usage", None)
                if not usage or usage.get("total_tokens", 0) == 0:
                    return 0  # Already logged by first article in this batch

                tokens_used = usage.get("total_tokens", 0)

                # IMPORTANT: Reset last_usage immediately to prevent duplicate counting!
                # In batch mode, on_success is called N times per batch but last_usage
                # only reflects 1 API call. Without reset, same tokens get counted N times.
                self.llm.last_usage = {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0}

                # Store for activity log display (all articles in batch show this)
                _last_batch_tokens = tokens_used

                with _engine.connect() as conn:
                    conn.execute(
                        text("""
                            INSERT INTO llm_usage
                            (article_id, prompt_tokens, completion_tokens, total_tokens, model_name, created_at)
                            VALUES (:aid, :pt, :ct, :tt, :model, NOW())
                        """),
                        {
                            "aid": article_id,
                            "pt": usage.get("prompt_tokens", 0),
                            "ct": usage.get("completion_tokens", 0),
                            "tt": tokens_used,
                            "model": self.llm.model_name,
                        },
                    )
                    conn.commit()

                _tokens_this_run += tokens_used
                total_cycle = _cycle_used + _tokens_this_run

                logger.info(
                    f"  📊 Tokens: +{tokens_used} | Run: {_tokens_this_run} | "
                    f"Cycle: {total_cycle}/{LLM_TOKEN_LIMIT}"
                )

                if total_cycle >= LLM_TOKEN_LIMIT:
                    logger.warning(
                        f"🛑 QUOTA REACHED! {total_cycle}/{LLM_TOKEN_LIMIT} tokens used. "
                        f"Stopping pipeline."
                    )
                    _quota_exceeded = True
                    # Log explicitly to the dashboard
                    _log_activity(
                        0,
                        "LLM Quota Reached",
                        "error",
                        f"Limit harian ({LLM_TOKEN_LIMIT}) tercapai. Sisa artikel dikembalikan ke antrian.",
                        stage="llm_quota"
                    )

                return tokens_used

            except Exception as e:
                logger.warning(f"Failed to log token usage: {e}")
                return 0

        def _log_activity(article_id: int, action: str, status: str, detail: str = "",
                          branch_id: str = None, stage: str = "llm_summary"):
            """Write an activity entry to the scrape_logs table."""
            try:
                with _engine.connect() as conn:
                    conn.execute(
                        text("""
                            INSERT INTO scrape_logs
                            (run_id, source_id, branch_id, stage, level, message, created_at)
                            VALUES (:run, :src, :branch, :stage, :lvl, :msg, NOW())
                        """),
                        {
                            "run": run_id,
                            "src": f"article_{article_id}",
                            "branch": branch_id,
                            "stage": stage,
                            "lvl": "INFO" if status == "success" else "ERROR",
                            "msg": f"{action}: {detail}" if detail else action,
                        },
                    )
                    conn.commit()
            except Exception as e:
                logger.warning(f"Failed to log activity: {e}")

        # Build article_id → branch_id mapping for activity logs
        _article_branch = {}
        for article in articles:
            _article_branch[article.id] = getattr(article, "branch_id", None)

        # Define callbacks
        def on_success(article_id: int, summary_json: dict):
            nonlocal _quota_exceeded
            if _quota_exceeded:
                # Quota already exceeded, skip saving and revert to pending
                self.article_repo.mark_article_summary_status(
                    article_id, SummaryStatus.PENDING
                )
                return
            self.article_repo.update_article_summary(
                article_id=article_id,
                summary_json=summary_json,
                summary_model=self.llm.model_name,
                status=SummaryStatus.DONE,
            )
            # Log token usage to DB (only counts once per batch API call)
            _log_token_usage(article_id)
            # Log activity — show per-article token cost (batch total ÷ batch size)
            per_article_tokens = _last_batch_tokens // max(_last_batch_size, 1)
            _log_activity(
                article_id,
                "LLM Summary",
                "success",
                f"model={self.llm.model_name}, tokens={per_article_tokens}",
                branch_id=str(_article_branch.get(article_id, "")) or None,
            )

        def on_failure(article_id: int, error_message: str):
            self.article_repo.mark_article_summary_status(
                article_id=article_id,
                status=SummaryStatus.FAILED,
                error_message=error_message,
            )
            _log_activity(
                article_id,
                "LLM Summary Failed",
                "error",
                error_message,
                branch_id=str(_article_branch.get(article_id, "")) or None,
            )

        # Estimated tokens per article (prompt + completion) for pre-check
        # Actual avg is ~200-300 tokens per article (batch mode) after optimization
        EST_TOKENS_PER_ARTICLE = 500

        # Process with batching + STRICT quota check
        stats = SummaryStats(total=len(articles))
        batch_size = self.article_summarizer.batch_size
        total_batches = (len(articles) + batch_size - 1) // batch_size

        for i in range(0, len(articles), batch_size):
            batch_idx = (i // batch_size) + 1
            batch = articles[i : i + batch_size]
            _last_batch_size = len(batch)  # Track for per-article token display

            # --- STRICT PRE-BATCH QUOTA CHECK ---
            current_total = _cycle_used + _tokens_this_run
            estimated_batch_cost = len(batch) * EST_TOKENS_PER_ARTICLE
            if current_total + estimated_batch_cost > LLM_TOKEN_LIMIT:
                logger.warning(
                    f"🛑 PRE-CHECK: Batch {batch_idx} would exceed quota "
                    f"({current_total}+{estimated_batch_cost} > {LLM_TOKEN_LIMIT}). Stopping."
                )
                _quota_exceeded = True

            if _quota_exceeded:
                # Mark ALL remaining articles back to pending
                remaining = articles[i:]
                for article in remaining:
                    self.article_repo.mark_article_summary_status(
                        article.id, SummaryStatus.PENDING
                    )
                stats.skipped += len(remaining)
                _log_activity(
                    0, "LLM Quota Guard", "error",
                    f"Kuota tercapai ({current_total}/{LLM_TOKEN_LIMIT}). {len(remaining)} artikel dikembalikan ke antrian.",
                    stage="llm_quota"
                )
                logger.info(f"Skipped {len(remaining)} articles (quota reached)")
                break

            # Log current batch progress to DB for frontend
            _log_activity(
                0, # 0 means systemic/batch log
                "LLM Batch Status",
                "success",
                f"Memproses batch {batch_idx}/{total_batches} ({len(batch)} artikel)...",
                branch_id=None,
                stage="llm_batch"
            )

            batch_stats = self.article_summarizer.process_articles(
                articles=batch,
                on_success=on_success,
                on_failure=on_failure,
            )
            stats.succeeded += batch_stats.succeeded
            stats.failed += batch_stats.failed
            stats.processed += batch_stats.processed
            stats.errors.extend(batch_stats.errors)

            # --- POST-BATCH QUOTA CHECK ---
            if _quota_exceeded:
                logger.info("Quota exceeded during batch processing, stopping.")

        stats.log()

        # Cleanup
        _engine.dispose()

        return stats

    # ==================== Tier 2: Branch Summaries ====================

    def run_branch_summaries(
        self,
        period_start: Optional[datetime] = None,
        period_end: Optional[datetime] = None,
    ) -> tuple:
        """
        Generate weekly summaries for each branch.

        Uses article-level summary_json (not raw text) as input.
        Returns (success_count, fail_count).
        """
        from backend.app.models import SummaryStatus

        logger.info("=" * 40)
        logger.info("Tier 2: Branch Summaries")
        logger.info("=" * 40)

        # Default period: last 7 days
        if period_end is None:
            period_end = datetime.utcnow()
        if period_start is None:
            period_start = period_end - timedelta(days=self.config.branch_period_days)

        # Get all branches
        from backend.app.models import Branch
        from sqlalchemy import select

        branches = []
        with self.article_repo.session_scope() as session:
            result = session.execute(select(Branch))
            branches = [(b.id, b.name) for b in result.scalars().all()]

        if not branches:
            logger.warning("No branches found in database")
            return (0, 0)

        success_count = 0
        fail_count = 0

        for branch_id, branch_name in branches:
            try:
                logger.info(f"Processing branch: {branch_name} ({branch_id})")

                # Get articles with completed summaries for this branch & period
                articles = self.article_repo.get_articles_for_period(
                    branch_id=branch_id,
                    period_start=period_start,
                    period_end=period_end,
                    summary_done_only=True,
                )

                # Extract article summary JSONs
                article_summaries = [
                    a.summary_json for a in articles
                    if a.summary_json is not None
                ]

                logger.info(f"  Found {len(article_summaries)} summarized articles")

                # Create branch summary record in DB
                branch_summary = self.summary_repo.create_branch_summary(
                    branch_id=branch_id,
                    period_start=period_start,
                    period_end=period_end,
                )

                # Generate summary via LLM
                summary_json = self.branch_summarizer.summarize(
                    branch_name=branch_name,
                    period_start=period_start,
                    period_end=period_end,
                    article_summaries=article_summaries,
                )

                # Save to DB
                self.summary_repo.update_branch_summary(
                    summary_id=branch_summary.id,
                    summary_json=summary_json,
                    summary_model=self.llm.model_name,
                    status=SummaryStatus.DONE,
                )

                logger.info(f"  Branch {branch_name} summary saved")
                success_count += 1

            except Exception as e:
                logger.error(f"  Branch {branch_name} failed: {e}")
                fail_count += 1
                # Try to update status to failed
                try:
                    if 'branch_summary' in locals():
                        self.summary_repo.update_branch_summary(
                            summary_id=branch_summary.id,
                            summary_json={},
                            summary_model=self.llm.model_name,
                            status=SummaryStatus.FAILED,
                            error_message=str(e),
                        )
                except Exception:
                    pass

        logger.info(f"Branch summaries: {success_count} success, {fail_count} failed")
        return (success_count, fail_count)

    # ==================== Tier 3: Global Summary ====================

    def run_global_summary(
        self,
        period_start: Optional[datetime] = None,
        period_end: Optional[datetime] = None,
    ) -> bool:
        """
        Generate global weekly summary from branch summaries.

        Returns True if successful.
        """
        from backend.app.models import SummaryStatus, BranchSummary
        from sqlalchemy import select

        logger.info("=" * 40)
        logger.info("Tier 3: Global Summary")
        logger.info("=" * 40)

        # Default period
        if period_end is None:
            period_end = datetime.utcnow()
        if period_start is None:
            period_start = period_end - timedelta(days=self.config.global_period_days)

        # Get completed branch summaries for this period
        with self.summary_repo.session_scope() as session:
            result = session.execute(
                select(BranchSummary)
                .where(BranchSummary.status == SummaryStatus.DONE)
                .where(BranchSummary.period_start >= period_start)
                .where(BranchSummary.period_end <= period_end)
            )
            branch_summary_records = list(result.scalars().all())

        if not branch_summary_records:
            logger.warning("No completed branch summaries found for global summary")
            return False

        # Extract branch summary JSONs
        branch_summaries = [
            bs.summary_json for bs in branch_summary_records
            if bs.summary_json is not None
        ]

        logger.info(f"Found {len(branch_summaries)} branch summaries")

        # Create global summary record
        global_summary = self.summary_repo.create_global_summary(
            period_start=period_start,
            period_end=period_end,
        )

        try:
            # Generate summary via LLM
            summary_json = self.global_summarizer.summarize(
                period_start=period_start,
                period_end=period_end,
                branch_summaries=branch_summaries,
            )

            # Save to DB
            self.summary_repo.update_global_summary(
                summary_id=global_summary.id,
                summary_json=summary_json,
                summary_model=self.llm.model_name,
                status=SummaryStatus.DONE,
            )

            logger.info("Global summary saved successfully")
            return True

        except Exception as e:
            logger.error(f"Global summary failed: {e}")
            self.summary_repo.update_global_summary(
                summary_id=global_summary.id,
                summary_json={},
                summary_model=self.llm.model_name,
                status=SummaryStatus.FAILED,
                error_message=str(e),
            )
            return False
