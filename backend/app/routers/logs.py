"""
Logs router - scrape logs and run statistics.
"""

from __future__ import annotations

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from ..deps import get_db
from ..models import ScrapeLog, ScrapeRunStats
from ..schemas import ScrapeLogResponse, RunStatsResponse

router = APIRouter(prefix="/logs", tags=["logs"])


@router.get("", response_model=List[ScrapeLogResponse])
async def list_logs(
    run_id: Optional[str] = None,
    source_id: Optional[str] = None,
    level: Optional[str] = None,
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """
    List scrape logs with filters.
    
    - **run_id**: Filter by run ID
    - **source_id**: Filter by source
    - **level**: Filter by level (INFO, WARNING, ERROR)
    - **limit**: Max results (default: 100, max: 500)
    """
    query = select(ScrapeLog)
    
    if run_id:
        query = query.where(ScrapeLog.run_id == run_id)
    if source_id:
        query = query.where(ScrapeLog.source_id == source_id)
    if level:
        query = query.where(ScrapeLog.level == level.upper())
    
    query = query.order_by(ScrapeLog.created_at.desc()).limit(limit)
    
    logs = db.execute(query).scalars().all()
    return [ScrapeLogResponse.model_validate(log) for log in logs]


@router.get("/errors", response_model=List[ScrapeLogResponse])
async def list_error_logs(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Get recent error logs."""
    query = (
        select(ScrapeLog)
        .where(ScrapeLog.level == "ERROR")
        .order_by(ScrapeLog.created_at.desc())
        .limit(limit)
    )
    
    logs = db.execute(query).scalars().all()
    return [ScrapeLogResponse.model_validate(log) for log in logs]


@router.get("/runs", response_model=List[RunStatsResponse])
async def list_runs(
    source_id: Optional[str] = None,
    branch_id: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """
    List scrape run statistics.
    
    - **source_id**: Filter by source
    - **branch_id**: Filter by branch
    - **status**: Filter by status (running, completed, failed)
    - **limit**: Max results (default: 20)
    """
    query = select(ScrapeRunStats)
    
    if source_id:
        query = query.where(ScrapeRunStats.source_id == source_id)
    if branch_id:
        query = query.where(ScrapeRunStats.branch_id == branch_id)
    if status:
        query = query.where(ScrapeRunStats.status == status)
    
    query = query.order_by(ScrapeRunStats.started_at.desc()).limit(limit)
    
    runs = db.execute(query).scalars().all()
    return [RunStatsResponse.model_validate(run) for run in runs]


@router.get("/runs/{run_id}", response_model=RunStatsResponse)
async def get_run(run_id: str, db: Session = Depends(get_db)):
    """Get details for a specific run."""
    run = db.execute(
        select(ScrapeRunStats).where(ScrapeRunStats.run_id == run_id)
    ).scalar_one_or_none()
    
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    
    return RunStatsResponse.model_validate(run)


@router.get("/runs/{run_id}/logs", response_model=List[ScrapeLogResponse])
async def get_run_logs(run_id: str, db: Session = Depends(get_db)):
    """Get all logs for a specific run."""
    query = (
        select(ScrapeLog)
        .where(ScrapeLog.run_id == run_id)
        .order_by(ScrapeLog.created_at)
    )
    
    logs = db.execute(query).scalars().all()
    return [ScrapeLogResponse.model_validate(log) for log in logs]


@router.get("/stats/summary")
async def get_logs_summary(db: Session = Depends(get_db)):
    """Get summary statistics for logs."""
    # Total runs
    total_runs = db.execute(select(func.count(ScrapeRunStats.id))).scalar() or 0
    
    # Completed runs
    completed = db.execute(
        select(func.count(ScrapeRunStats.id))
        .where(ScrapeRunStats.status == "completed")
    ).scalar() or 0
    
    # Failed runs
    failed = db.execute(
        select(func.count(ScrapeRunStats.id))
        .where(ScrapeRunStats.status == "failed")
    ).scalar() or 0
    
    # Total articles scraped (sum of articles_valid)
    total_articles = db.execute(
        select(func.sum(ScrapeRunStats.articles_valid))
    ).scalar() or 0
    
    # Error count
    error_count = db.execute(
        select(func.count(ScrapeLog.id))
        .where(ScrapeLog.level == "ERROR")
    ).scalar() or 0
    
    return {
        "total_runs": total_runs,
        "completed_runs": completed,
        "failed_runs": failed,
        "success_rate": round(completed / total_runs * 100, 1) if total_runs > 0 else 0,
        "total_articles_scraped": total_articles,
        "total_errors": error_count,
    }
