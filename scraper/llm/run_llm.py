"""
Entry point for running LLM worker.
Usage:
    python -m scraper.llm.run_llm           # Process articles from database
    python -m scraper.llm.run_llm --demo    # Run demo with hardcoded articles
    python -m scraper.llm.run_llm --batch 20  # Process 20 articles
"""

import argparse
from scraper.llm.llm_worker import run_llm, run_llm_demo

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="LLM Worker for article classification")
    parser.add_argument("--demo", action="store_true", help="Run demo with hardcoded articles")
    parser.add_argument("--batch", type=int, default=10, help="Batch size (default: 10)")
    parser.add_argument("--quiet", action="store_true", help="Suppress output")
    
    args = parser.parse_args()
    
    if args.demo:
        run_llm_demo()
    else:
        run_llm(batch_size=args.batch, verbose=not args.quiet)
