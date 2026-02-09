"""
Branches router - branch management and stats.
"""

from __future__ import annotations

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from ..deps import get_db
from ..models import Branch, Article, Source, ScrapeStatus
from ..schemas import (
    BranchResponse,
    BranchListResponse,
    SourceResponse,
    ScrapeRequest,
    ScrapeResponse,
)

router = APIRouter(prefix="/branches", tags=["branches"])


@router.get("", response_model=BranchListResponse)
async def list_branches(db: Session = Depends(get_db)):
    """List all branches with article counts."""
    
    query = (
        select(
            Branch,
            func.count(Article.id).label("article_count")
        )
        .outerjoin(Article, Branch.id == Article.branch_id)
        .group_by(Branch.id)
        .order_by(Branch.name)
    )
    
    results = db.execute(query).all()
    
    items = []
    for branch, count in results:
        item = BranchResponse(
            id=branch.id,
            name=branch.name,
            created_at=branch.created_at,
            article_count=count or 0,
        )
        items.append(item)
    
    return BranchListResponse(items=items, total=len(items))


@router.get("/{branch_id}", response_model=BranchResponse)
async def get_branch(branch_id: str, db: Session = Depends(get_db)):
    """Get branch details."""
    branch = db.get(Branch, branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="Branch not found")
    
    
    count = db.execute(
        select(func.count(Article.id))
        .where(Article.branch_id == branch_id)
    ).scalar() or 0
    
    return BranchResponse(
        id=branch.id,
        name=branch.name,
        created_at=branch.created_at,
        article_count=count,
    )


@router.get("/{branch_id}/sources", response_model=list[SourceResponse])
async def get_branch_sources(branch_id: str, db: Session = Depends(get_db)):
    """Get all sources for a branch."""
    # Verify branch exists
    branch = db.get(Branch, branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="Branch not found")
    
    query = (
        select(
            Source,
            func.count(Article.id).label("article_count")
        )
        .outerjoin(Article, Source.id == Article.source_id)
        .where(Source.branch_id == branch_id)
        .group_by(Source.id)
    )
    
    results = db.execute(query).all()
    
    items = []
    for source, count in results:
        items.append(SourceResponse(
            id=source.id,
            name=source.name,
            base_url=source.base_url,
            branch_id=source.branch_id,
            enabled=source.enabled,
            article_count=count or 0,
        ))
    
    return items


@router.get("/{branch_id}/stats")
async def get_branch_stats(branch_id: str, db: Session = Depends(get_db)):
    """Get statistics for a branch."""
    branch = db.get(Branch, branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="Branch not found")
    
    # Total articles
    total = db.execute(
        select(func.count(Article.id))
        .where(Article.branch_id == branch_id)
    ).scalar() or 0
    
    # By status
    done = db.execute(
        select(func.count(Article.id))
        .where(Article.branch_id == branch_id)
        .where(Article.scrape_status == ScrapeStatus.DONE)
    ).scalar() or 0
    
    failed = db.execute(
        select(func.count(Article.id))
        .where(Article.branch_id == branch_id)
        .where(Article.scrape_status == ScrapeStatus.FAILED)
    ).scalar() or 0
    
    # By tag (count articles containing each tag)
    tags_query = (
        select(func.unnest(Article.tags).label("tag"), func.count().label("count"))
        .where(Article.branch_id == branch_id)
        .where(Article.tags.isnot(None))
        .group_by(func.unnest(Article.tags))
    )
    tag_results = db.execute(tags_query).all()
    tags_count = {row.tag: row.count for row in tag_results}
    
    return {
        "branch_id": branch_id,
        "branch_name": branch.name,
        "total_articles": total,
        "done": done,
        "failed": failed,
        "by_tag": tags_count,
    }


@router.post("/{branch_id}/scrape", response_model=ScrapeResponse)
async def trigger_branch_scrape(
    branch_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """
    Trigger manual scraping for a branch.
    
    This runs in the background and returns immediately.
    """
    branch = db.get(Branch, branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="Branch not found")
    
    # Generate run_id
    from datetime import datetime
    run_id = f"manual_{branch_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    
    # TODO: Add background task to run scraping
    # background_tasks.add_task(run_scrape_for_branch, branch_id, run_id)
    
    return ScrapeResponse(
        run_id=run_id,
        status="queued",
        message=f"Scraping queued for branch: {branch.name}",
    )
