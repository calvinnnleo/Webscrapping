"""
Token Logger - Track LLM token usage and broadcast via WebSocket.
"""

from __future__ import annotations

import os
import logging
from datetime import datetime
from typing import Optional, List, Dict, Any
from dataclasses import dataclass, field
from collections import deque

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker, Session

logger = logging.getLogger(__name__)


@dataclass
class TokenUsage:
    """Token usage record."""
    article_id: int
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    model_name: str
    created_at: datetime = field(default_factory=datetime.utcnow)


class TokenLogger:
    """
    Track LLM token usage and provide real-time updates.
    
    Usage:
        logger = TokenLogger()
        logger.log_usage(article_id=1, prompt=100, completion=50, model="gemini")
        
        # Get recent usage
        recent = logger.get_recent_usage(limit=10)
        
        # Get totals
        totals = logger.get_usage_totals()
    """
    
    def __init__(self, database_url: Optional[str] = None, max_memory_records: int = 1000):
        """
        Initialize Token Logger.
        
        Args:
            database_url: PostgreSQL connection string (optional)
            max_memory_records: Max records to keep in memory for fast access
        """
        self.database_url = database_url or os.getenv("DATABASE_URL")
        self.max_memory_records = max_memory_records
        
        # In-memory storage for fast access
        self._recent_usage: deque[TokenUsage] = deque(maxlen=max_memory_records)
        
        # Running totals
        self._total_prompt_tokens = 0
        self._total_completion_tokens = 0
        self._total_requests = 0
        
        # Callbacks for real-time updates
        self._callbacks: List[callable] = []
        
        # Database setup
        self._engine = None
        self._session_factory = None
    
    def _get_session(self) -> Session:
        """Get database session."""
        if self._engine is None:
            self._engine = create_engine(self.database_url, pool_pre_ping=True)
            self._session_factory = sessionmaker(bind=self._engine)
        return self._session_factory()
    
    def log_usage(
        self,
        article_id: int,
        prompt_tokens: int,
        completion_tokens: int,
        model_name: str,
        save_to_db: bool = True,
    ) -> TokenUsage:
        """
        Log token usage.
        
        Args:
            article_id: ID of the article being processed
            prompt_tokens: Number of prompt tokens used
            completion_tokens: Number of completion tokens used
            model_name: Name of the LLM model
            save_to_db: Whether to persist to database
        
        Returns:
            TokenUsage record
        """
        usage = TokenUsage(
            article_id=article_id,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=prompt_tokens + completion_tokens,
            model_name=model_name,
        )
        
        # Update in-memory storage
        self._recent_usage.append(usage)
        
        # Update running totals
        self._total_prompt_tokens += prompt_tokens
        self._total_completion_tokens += completion_tokens
        self._total_requests += 1
        
        # Save to database if requested
        if save_to_db:
            self._save_to_db(usage)
        
        # Notify callbacks
        self._notify_callbacks(usage)
        
        logger.debug(
            f"Token usage logged: article={article_id}, "
            f"prompt={prompt_tokens}, completion={completion_tokens}, "
            f"model={model_name}"
        )
        
        return usage
    
    def _save_to_db(self, usage: TokenUsage) -> None:
        """Save token usage to database."""
        try:
            session = self._get_session()
            
            # Insert into llm_usage table
            from sqlalchemy import text
            session.execute(
                text("""
                    INSERT INTO llm_usage 
                    (article_id, prompt_tokens, completion_tokens, total_tokens, model_name, created_at)
                    VALUES (:article_id, :prompt, :completion, :total, :model, :created_at)
                """),
                {
                    "article_id": usage.article_id,
                    "prompt": usage.prompt_tokens,
                    "completion": usage.completion_tokens,
                    "total": usage.total_tokens,
                    "model": usage.model_name,
                    "created_at": usage.created_at,
                }
            )
            session.commit()
            session.close()
        except Exception as e:
            logger.error(f"Failed to save token usage to DB: {e}")
    
    def get_recent_usage(self, limit: int = 50) -> List[TokenUsage]:
        """Get recent token usage records."""
        records = list(self._recent_usage)
        records.reverse()  # Most recent first
        return records[:limit]
    
    def get_usage_totals(self) -> Dict[str, Any]:
        """Get total token usage statistics."""
        return {
            "total_prompt_tokens": self._total_prompt_tokens,
            "total_completion_tokens": self._total_completion_tokens,
            "total_tokens": self._total_prompt_tokens + self._total_completion_tokens,
            "total_requests": self._total_requests,
            "avg_tokens_per_request": (
                (self._total_prompt_tokens + self._total_completion_tokens) / self._total_requests
                if self._total_requests > 0 else 0
            ),
        }
    
    def get_usage_by_model(self) -> Dict[str, Dict[str, int]]:
        """Get token usage grouped by model."""
        model_usage: Dict[str, Dict[str, int]] = {}
        
        for usage in self._recent_usage:
            if usage.model_name not in model_usage:
                model_usage[usage.model_name] = {
                    "prompt_tokens": 0,
                    "completion_tokens": 0,
                    "total_tokens": 0,
                    "requests": 0,
                }
            
            model_usage[usage.model_name]["prompt_tokens"] += usage.prompt_tokens
            model_usage[usage.model_name]["completion_tokens"] += usage.completion_tokens
            model_usage[usage.model_name]["total_tokens"] += usage.total_tokens
            model_usage[usage.model_name]["requests"] += 1
        
        return model_usage
    
    def register_callback(self, callback: callable) -> None:
        """Register callback for real-time updates."""
        self._callbacks.append(callback)
    
    def unregister_callback(self, callback: callable) -> None:
        """Unregister callback."""
        if callback in self._callbacks:
            self._callbacks.remove(callback)
    
    def _notify_callbacks(self, usage: TokenUsage) -> None:
        """Notify all registered callbacks."""
        data = {
            "type": "token_usage",
            "article_id": usage.article_id,
            "prompt_tokens": usage.prompt_tokens,
            "completion_tokens": usage.completion_tokens,
            "total_tokens": usage.total_tokens,
            "model": usage.model_name,
            "timestamp": usage.created_at.isoformat(),
            "totals": self.get_usage_totals(),
        }
        
        for callback in self._callbacks:
            try:
                callback(data)
            except Exception as e:
                logger.error(f"Callback error: {e}")


# Singleton instance
_token_logger: Optional[TokenLogger] = None


def get_token_logger() -> TokenLogger:
    """Get or create token logger instance."""
    global _token_logger
    if _token_logger is None:
        _token_logger = TokenLogger()
    return _token_logger
