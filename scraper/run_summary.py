"""Quick script to run the summarization pipeline."""
import sys
import os
import logging

# Setup path
sys.path.insert(0, os.path.dirname(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '..', 'backend', '.env'))

from summarizer.pipeline import SummaryPipeline, SummaryPipelineConfig

<<<<<<< HEAD
DB_URL = os.getenv("DATABASE_URL")
if not DB_URL:
    logging.warning("DATABASE_URL not set in environment, summarization may fail")
=======
DB_URL = os.getenv("DATABASE_URL", "postgresql://postgres:cubecult@localhost:5432/webscrap")
>>>>>>> origin/calvin
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "gemini")  # "gemini" or "grok"


def run_article_summaries():
    """Run Tier 1: Article-level summaries only."""
    config = SummaryPipelineConfig(
        database_url=DB_URL,
        llm_provider=LLM_PROVIDER,
        article_batch_size=5,
        article_fetch_limit=200,
        run_article_summaries=True,
        run_branch_summaries=False,
        run_global_summaries=False,
    )
    pipeline = SummaryPipeline(config)
    result = pipeline.run_all()
    return result


def run_branch_summaries():
    """Run Tier 2: Branch-level weekly summaries only."""
    config = SummaryPipelineConfig(
        database_url=DB_URL,
        llm_provider=LLM_PROVIDER,
        run_article_summaries=False,
        run_branch_summaries=True,
        run_global_summaries=False,
    )
    pipeline = SummaryPipeline(config)
    result = pipeline.run_all()
    return result


def run_global_summary():
    """Run Tier 3: Global weekly summary only."""
    config = SummaryPipelineConfig(
        database_url=DB_URL,
        llm_provider=LLM_PROVIDER,
        run_article_summaries=False,
        run_branch_summaries=False,
        run_global_summaries=True,
    )
    pipeline = SummaryPipeline(config)
    result = pipeline.run_all()
    return result


def run_all():
    """Run all 3 tiers sequentially."""
    config = SummaryPipelineConfig(
        database_url=DB_URL,
        llm_provider=LLM_PROVIDER,
        article_batch_size=5,
        article_fetch_limit=500,
    )
    pipeline = SummaryPipeline(config)
    result = pipeline.run_all()
    return result


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Run LLM summary pipeline")
    parser.add_argument(
        "--tier",
        choices=["articles", "branches", "global", "all"],
        default="all",
        help="Which tier to run (default: all)",
    )
    parser.add_argument(
        "--provider",
        choices=["gemini", "grok"],
        default=None,
        help="LLM provider override",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=5,
        help="Articles per batch for Tier 1 (default: 5)",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=200,
        help="Max articles to process in Tier 1 (default: 200)",
    )

    args = parser.parse_args()

    if args.provider:
        LLM_PROVIDER = args.provider

    print(f"\n{'='*60}")
    print(f"LLM Summary Pipeline")
    print(f"Provider: {LLM_PROVIDER}")
    print(f"Tier: {args.tier}")
    print(f"{'='*60}\n")

    if args.tier == "articles":
        result = run_article_summaries()
    elif args.tier == "branches":
        result = run_branch_summaries()
    elif args.tier == "global":
        result = run_global_summary()
    else:
        result = run_all()

    print(f"\nPipeline finished in {result.duration_seconds:.1f}s")
    if result.errors:
        print(f"Errors: {len(result.errors)}")
        for e in result.errors[:5]:
            print(f"  - {e}")
    print("Done!")
