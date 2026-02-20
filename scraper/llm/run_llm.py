"""
Entry point for running LLM worker.
Usage:
    python -m scraper.llm.run_llm           # Process articles from database
    python -m scraper.llm.run_llm --demo    # Run demo with hardcoded articles
    python -m scraper.llm.run_llm --batch 20  # Process 20 articles
"""

import argparse
from scraper.llm.llm_worker import run_llm

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="LLM Worker for article classification")
    parser.add_argument("--demo", action="store_true", help="Run demo with hardcoded articles")
    parser.add_argument("--batch", type=int, default=10, help="Batch size (default: 10)")
    parser.add_argument("--all", action="store_true", help="Process all pending articles until done")
    parser.add_argument("--quiet", action="store_true", help="Suppress output")
    
    args = parser.parse_args()
    
    if args.all:
        import time
        print("Processing ALL pending articles...")
        while True:
            # Run a batch
            processed = run_llm(batch_size=args.batch, verbose=not args.quiet)
            # If nothing processed, we are done
            if processed == 0:
                print("No more pending articles. Done!")
                break
            print("Batch complete, continuing...")
            time.sleep(0.5)
    else:
        run_llm(batch_size=args.batch, verbose=not args.quiet)
