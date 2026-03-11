"""
Scheduler - Cron jobs for automated scraping.
"""

from __future__ import annotations

import os
import logging
from datetime import datetime
from typing import Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger

logger = logging.getLogger(__name__)

# Configuration from environment
SCRAPING_SCHEDULE_DAYS = int(os.getenv("SCRAPING_SCHEDULE_DAYS", "7")) # 1x per minggu
SCRAPING_HOUR = int(os.getenv("SCRAPING_HOUR", "23"))
SCRAPING_MINUTE = int(os.getenv("SCRAPING_MINUTE", "0"))
RAM_THRESHOLD_GB = float(os.getenv("RAM_THRESHOLD_GB", "5.5"))


class ScrapingScheduler:
    """
    Scheduler for automated scraping jobs.
    
    Usage:
        scheduler = ScrapingScheduler()
        scheduler.start()
        
        # Later...
        scheduler.shutdown()
    """
    
    def __init__(self):
        self.scheduler = AsyncIOScheduler()
        self._is_running = False
    
    def setup_jobs(self):
        """Configure scheduled jobs."""
        
        # Main scraping job - runs every N days at specified time
        self.scheduler.add_job(
            self.run_daily_scrape,
            trigger=CronTrigger(
                day=f"*/{SCRAPING_SCHEDULE_DAYS}",
                hour=SCRAPING_HOUR,
                minute=SCRAPING_MINUTE,
            ),
            id="daily_scrape",
            name="Daily News Scraping",
            replace_existing=True,
        )
        
        # Weather scraping - runs daily in the morning
        self.scheduler.add_job(
            self.run_weather_scrape,
            trigger=CronTrigger(
                hour=6,
                minute=0,
            ),
            id="weather_scrape",
            name="Daily Weather Scraping",
            replace_existing=True,
        )
        
        # Summarization job - runs daily to process backlog within token limit
        self.scheduler.add_job(
            self.run_summarization,
            trigger=CronTrigger(
                hour=2, # run at 2 AM every day
                minute=0,
            ),
            id="summarization",
            name="Article Summarization",
            replace_existing=True,
        )
        
        logger.info(
            f"Jobs configured: scraping every {SCRAPING_SCHEDULE_DAYS} days at {SCRAPING_HOUR}:{SCRAPING_MINUTE:02d}"
        )
    
    def start(self):
        """Start the scheduler."""
        if not self._is_running:
            self.setup_jobs()
            self.scheduler.start()
            self._is_running = True
            logger.info("Scheduler started")
    
    def shutdown(self):
        """Shutdown the scheduler."""
        if self._is_running:
            self.scheduler.shutdown()
            self._is_running = False
            logger.info("Scheduler shutdown")
    
    async def run_daily_scrape(self):
        """
        Run the daily scraping job.
        
        This job:
        1. Checks RAM availability
        2. Runs scraping for all active branches
        3. Logs results
        """
        import sys
        sys.path.insert(0, str(__file__).rsplit("scheduler", 1)[0])
        
        from scraper.scraper.guards import RAMGuard
        
        logger.info("Starting daily scrape job...")
        run_id = f"cron_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        # Check RAM
        guard = RAMGuard(
            warning_threshold=70.0,
            critical_threshold=85.0,
        )
        
        if not guard.can_proceed():
            logger.error(f"[{run_id}] RAM critical, waiting for cooldown...")
            if not guard.wait_until_safe(check_interval_sec=10, max_wait_sec=120):
                logger.error(f"[{run_id}] RAM still critical after cooldown, skipping scrape")
                return
        
        try:
            # Import and run pipeline
            from scraper.scraper.pipeline import run_scraping
            
            database_url = os.getenv("DATABASE_URL")
            
            # Get sources config path
            config_path = os.path.join(
                os.path.dirname(__file__),
                "..", "app", "..", "..", "scraper", "scraper", "config", "sources.yaml"
            )
            config_path = os.path.normpath(config_path)
            
            metrics = run_scraping(
                database_url=database_url,
                sources_config_path=config_path,
            )
            
            logger.info(
                f"[{run_id}] Scraping completed: "
                f"sources={metrics.sources_processed}, "
                f"articles={metrics.total_extracted}"
            )
            
        except Exception as e:
            logger.error(f"[{run_id}] Scraping failed: {e}", exc_info=True)
    
    async def run_weather_scrape(self):
        """Run weather scraping for all branches."""
        logger.info("Starting weather scrape job...")
        
        try:
            from scraper.scraper.bmkg_scraper import BMKGScraper
            
            scraper = BMKGScraper()
            weather_data = await scraper.scrape_all_branches()
            
            if weather_data:
                saved = await scraper.save_to_database(weather_data)
                logger.info(f"Weather scrape completed: {saved} records saved")
            else:
                logger.warning("No weather data retrieved")
            
            await scraper.close()
            
        except Exception as e:
            logger.error(f"Weather scraping failed: {e}", exc_info=True)
    
    async def run_summarization(self):
        """Run LLM summarization for pending articles."""
        logger.info("Starting summarization job...")
        
        try:
            from app.services.llm_service import get_llm_service
            from app.services.token_logger import get_token_logger
            from app.deps import get_db
            from app.models import Article, SummaryStatus
            from sqlalchemy import select
            
            llm_service = get_llm_service()
            token_logger = get_token_logger()
            
            # Get pending articles
            database_url = os.getenv("DATABASE_URL")
            
            from sqlalchemy import create_engine
            from sqlalchemy.orm import sessionmaker
            
            engine = create_engine(database_url)
            Session = sessionmaker(bind=engine)
            session = Session()
            
            pending = session.execute(
                select(Article)
                .where(Article.summary_status == SummaryStatus.PENDING)
                .limit(20)
            ).scalars().all()
            
            logger.info(f"Found {len(pending)} articles pending summarization")
            
            summarized = 0
            for article in pending:
                try:
                    # Update status to processing
                    article.summary_status = SummaryStatus.PROCESSING
                    session.commit()
                    
                    # Summarize
                    result = await llm_service.summarize_article(
                        title=article.title or "",
                        content=article.content_text or "",
                    )
                    
                    # Update article
                    article.summary = result.summary
                    article.summary_status = SummaryStatus.DONE
                    article.summary_model = result.model
                    article.summarized_at = datetime.utcnow()
                    
                    # Log tokens
                    token_logger.log_usage(
                        article_id=article.id,
                        prompt_tokens=result.tokens_used["prompt"],
                        completion_tokens=result.tokens_used["completion"],
                        model_name=result.model,
                    )
                    
                    session.commit()
                    summarized += 1
                    
                except Exception as e:
                    logger.error(f"Failed to summarize article {article.id}: {e}")
                    article.summary_status = SummaryStatus.FAILED
                    session.commit()
            
            session.close()
            logger.info(f"Summarization completed: {summarized} articles processed")
            
        except Exception as e:
            logger.error(f"Summarization job failed: {e}", exc_info=True)
    
    def trigger_scrape_now(self, branch_id: Optional[str] = None):
        """Trigger an immediate scrape job."""
        self.scheduler.add_job(
            self.run_daily_scrape,
            id=f"manual_scrape_{datetime.now().timestamp()}",
            name="Manual Scrape",
        )
        logger.info("Manual scrape job triggered")


# Singleton instance
_scheduler: Optional[ScrapingScheduler] = None


def get_scheduler() -> ScrapingScheduler:
    """Get or create scheduler instance."""
    global _scheduler
    if _scheduler is None:
        _scheduler = ScrapingScheduler()
    return _scheduler
