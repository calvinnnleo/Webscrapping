"""
Token Usage API endpoints.
Exposes LLM token usage data, quota status, and daily breakdowns
for the Analytics dashboard.
"""

import os
import logging
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/llm", tags=["LLM Usage"])

# Quota config (shared with llm_client.py via env)
LLM_TOKEN_LIMIT = int(os.getenv("LLM_TOKEN_LIMIT", "50000"))
LLM_CYCLE_DAYS = int(os.getenv("LLM_CYCLE_DAYS", "1"))


# ==================== Schemas ====================

class QuotaResponse(BaseModel):
    used: int
    limit: int
    remaining: int
    cycle_days: int
    cycle_start: Optional[str] = None
    reset_at: Optional[str] = None


class DailyUsageItem(BaseModel):
    date: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    request_count: int
    model: Optional[str] = None


class UsageSummary(BaseModel):
    total_prompt_tokens: int
    total_completion_tokens: int
    total_tokens: int
    total_requests: int
    models_used: list[str]


class ModelBreakdown(BaseModel):
    model: str
    total_tokens: int
    request_count: int


# ==================== Helpers ====================

def _get_db_engine():
    """Create a one-shot SQLAlchemy engine."""
    from sqlalchemy import create_engine
    db_url = os.getenv("DATABASE_URL", "postgresql://postgres:12345@localhost:5432/webscrap")
    return create_engine(db_url, pool_pre_ping=True)


def _ensure_table(conn):
    """Ensure the llm_usage table exists."""
    from sqlalchemy import text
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


# ==================== Endpoints ====================

@router.get("/quota", response_model=QuotaResponse)
async def get_quota():
    """
    Get current LLM token quota status.
    Shows how many tokens have been used in the current cycle
    and how many remain.
    """
    engine = _get_db_engine()
    from sqlalchemy import text

    # Compute cycle boundaries based on 08:00 WIB (01:00 UTC) daily reset
    now_utc = datetime.utcnow()
    # Today's reset point: 01:00 UTC = 08:00 WIB
    today_reset = now_utc.replace(hour=1, minute=0, second=0, microsecond=0)
    if now_utc < today_reset:
        # Before 08:00 WIB → current cycle started yesterday at 08:00 WIB
        cycle_start = today_reset - timedelta(days=LLM_CYCLE_DAYS)
        reset_at = today_reset
    else:
        # After 08:00 WIB → current cycle started today at 08:00 WIB
        cycle_start = today_reset
        reset_at = today_reset + timedelta(days=LLM_CYCLE_DAYS)

    try:
        with engine.connect() as conn:
            _ensure_table(conn)
            row = conn.execute(
                text("SELECT COALESCE(SUM(total_tokens), 0) FROM llm_usage WHERE created_at >= :cs"),
                {"cs": cycle_start},
            ).fetchone()

        used = row[0] if row else 0
        remaining = max(0, LLM_TOKEN_LIMIT - used)

        return QuotaResponse(
            used=used,
            limit=LLM_TOKEN_LIMIT,
            remaining=remaining,
            cycle_days=LLM_CYCLE_DAYS,
            cycle_start=cycle_start.isoformat(),
            reset_at=reset_at.isoformat(),
        )
    finally:
        engine.dispose()


@router.get("/usage", response_model=UsageSummary)
async def get_usage_summary(days: int = Query(default=30, ge=1, le=365)):
    """
    Get aggregated LLM token usage summary.
    """
    engine = _get_db_engine()
    from sqlalchemy import text

    since = datetime.utcnow() - timedelta(days=days)

    try:
        with engine.connect() as conn:
            _ensure_table(conn)

            row = conn.execute(
                text("""
                    SELECT
                        COALESCE(SUM(prompt_tokens), 0),
                        COALESCE(SUM(completion_tokens), 0),
                        COALESCE(SUM(total_tokens), 0),
                        COUNT(*)
                    FROM llm_usage
                    WHERE created_at >= :since
                """),
                {"since": since},
            ).fetchone()

            models_rows = conn.execute(
                text("""
                    SELECT DISTINCT model_name
                    FROM llm_usage
                    WHERE created_at >= :since AND model_name IS NOT NULL
                """),
                {"since": since},
            ).fetchall()

        return UsageSummary(
            total_prompt_tokens=row[0],
            total_completion_tokens=row[1],
            total_tokens=row[2],
            total_requests=row[3],
            models_used=[r[0] for r in models_rows],
        )
    finally:
        engine.dispose()


@router.get("/usage/daily", response_model=list[DailyUsageItem])
async def get_daily_usage(days: int = Query(default=30, ge=1, le=365)):
    """
    Get daily breakdown of LLM token usage for charts.
    """
    engine = _get_db_engine()
    from sqlalchemy import text

    since = datetime.utcnow() - timedelta(days=days)

    try:
        with engine.connect() as conn:
            _ensure_table(conn)

            rows = conn.execute(
                text("""
                    SELECT
                        DATE(created_at) AS usage_date,
                        COALESCE(SUM(prompt_tokens), 0),
                        COALESCE(SUM(completion_tokens), 0),
                        COALESCE(SUM(total_tokens), 0),
                        COUNT(*)
                    FROM llm_usage
                    WHERE created_at >= :since
                    GROUP BY DATE(created_at)
                    ORDER BY usage_date
                """),
                {"since": since},
            ).fetchall()

        return [
            DailyUsageItem(
                date=str(r[0]),
                prompt_tokens=r[1],
                completion_tokens=r[2],
                total_tokens=r[3],
                request_count=r[4],
            )
            for r in rows
        ]
    finally:
        engine.dispose()


@router.get("/usage/by-model", response_model=list[ModelBreakdown])
async def get_usage_by_model(days: int = Query(default=30, ge=1, le=365)):
    """
    Get token usage breakdown by model.
    """
    engine = _get_db_engine()
    from sqlalchemy import text

    since = datetime.utcnow() - timedelta(days=days)

    try:
        with engine.connect() as conn:
            _ensure_table(conn)

            rows = conn.execute(
                text("""
                    SELECT
                        COALESCE(model_name, 'unknown') AS model,
                        COALESCE(SUM(total_tokens), 0),
                        COUNT(*)
                    FROM llm_usage
                    WHERE created_at >= :since
                    GROUP BY model_name
                    ORDER BY SUM(total_tokens) DESC
                """),
                {"since": since},
            ).fetchall()

        return [
            ModelBreakdown(
                model=r[0],
                total_tokens=r[1],
                request_count=r[2],
            )
            for r in rows
        ]
    finally:
        engine.dispose()
