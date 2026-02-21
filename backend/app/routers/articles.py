"""
Articles router - CRUD operations for articles.
"""

from __future__ import annotations

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from ..deps import get_db
from ..models import Article, ScrapeStatus, SummaryStatus
from ..schemas import (
    ArticleResponse,
    ArticleListResponse,
    ArticleSummaryRequest,
    ArticleSummaryResponse,
)

router = APIRouter(prefix="/articles", tags=["articles"])


@router.get("", response_model=ArticleListResponse)
async def list_articles(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    branch_id: Optional[str] = None,
    source_id: Optional[str] = None,
    tag: Optional[str] = None,
    status: Optional[str] = None,
    local_first: bool = Query(True, description="If true and branch_id is set, prioritize local branch articles"),
    db: Session = Depends(get_db),
):
    """
    List articles with pagination and filters.
    
    - **page**: Page number (default: 1)
    - **page_size**: Items per page (default: 20, max: 100)
    - **branch_id**: Filter by branch OR prioritize branch (see local_first)
    - **local_first**: If true (default), shows ALL articles but with branch_id articles first
    - **source_id**: Filter by source
    - **tag**: Filter by tag (Weather, Industry, Policy, Economy)
    - **status**: Filter by scrape status (pending, done, failed)
    """
    query = select(Article).where(Article.scrape_status == ScrapeStatus.DONE)
    count_query = select(func.count(Article.id)).where(
        Article.scrape_status == ScrapeStatus.DONE
    )

    # Apply filters
    if branch_id and not local_first:
        # Strict filter: only show articles from this branch
        query = query.where(Article.branch_id == branch_id)
        count_query = count_query.where(Article.branch_id == branch_id)
    
    if source_id:
        query = query.where(Article.source_id == source_id)
        count_query = count_query.where(Article.source_id == source_id)
    
    if tag:
        query = query.where(Article.tags.contains([tag]))
        count_query = count_query.where(Article.tags.contains([tag]))
    
    if status:
        status_enum = ScrapeStatus(status)
        query = query.where(Article.scrape_status == status_enum)
        count_query = count_query.where(Article.scrape_status == status_enum)

    # Get total count
    total = db.execute(count_query).scalar() or 0

    # Apply pagination with priority sorting
    offset = (page - 1) * page_size
    
    if branch_id and local_first:
        # Priority sorting: local branch first, then published_at desc
        # Use case expression to sort: 0 for matching branch (first), 1 for others
        from sqlalchemy import case
        priority = case(
            (Article.branch_id == branch_id, 0),
            else_=1
        )
        query = query.order_by(priority, Article.published_at.desc().nullslast())
    else:
        query = query.order_by(Article.published_at.desc().nullslast())
    
    query = query.offset(offset).limit(page_size)

    articles = db.execute(query).scalars().all()

    return ArticleListResponse(
        items=[ArticleResponse.model_validate(a) for a in articles],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/search", response_model=ArticleListResponse)
async def search_articles(
    q: str = Query(..., min_length=2, description="Search query"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    branch_id: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """
    Full-text search articles.
    
    - **q**: Search query (required, min 2 characters)
    """
    
    search_term = f"%{q}%"
    
    query = (
        select(Article)
        .where(Article.scrape_status == ScrapeStatus.DONE)
        .where(
            (Article.title.ilike(search_term)) | 
            (Article.content_text.ilike(search_term))
        )
    )
    count_query = (
        select(func.count(Article.id))
        .where(Article.scrape_status == ScrapeStatus.DONE)
        .where(
            (Article.title.ilike(search_term)) | 
            (Article.content_text.ilike(search_term))
        )
    )

    if branch_id:
        query = query.where(Article.branch_id == branch_id)
        count_query = count_query.where(Article.branch_id == branch_id)

    total = db.execute(count_query).scalar() or 0

    offset = (page - 1) * page_size
    query = query.order_by(Article.published_at.desc().nullslast())
    query = query.offset(offset).limit(page_size)

    articles = db.execute(query).scalars().all()

    return ArticleListResponse(
        items=[ArticleResponse.model_validate(a) for a in articles],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


<<<<<<< HEAD
@router.get("/pending-summary", response_model=List[ArticleResponse])
async def get_pending_summary_articles(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Get articles pending LLM summarization."""
    query = (
        select(Article)
        .where(Article.summary_status == SummaryStatus.PENDING)
        .where(Article.scrape_status == ScrapeStatus.DONE)
        .order_by(Article.scraped_at.desc())
        .limit(limit)
    )
    
    articles = db.execute(query).scalars().all()
    return [ArticleResponse.model_validate(a) for a in articles]
=======
@router.get("/{article_id}", response_model=ArticleResponse)
async def get_article(article_id: int, db: Session = Depends(get_db)):
    """Get article by ID."""
    article = db.get(Article, article_id)
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return ArticleResponse.model_validate(article)
>>>>>>> origin/calvin


@router.get("/by-branch/{branch_id}", response_model=ArticleListResponse)
async def get_articles_by_branch(
    branch_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Get articles for a specific branch."""
    return await list_articles(
        page=page,
        page_size=page_size,
        branch_id=branch_id,
<<<<<<< HEAD
        source_id=None,
        tag=None,
        status=None,
        local_first=True,
=======
>>>>>>> origin/calvin
        db=db,
    )


@router.get("/by-tag/{tag}", response_model=ArticleListResponse)
async def get_articles_by_tag(
    tag: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """
    Get articles by tag.
    
    Valid tags: Weather, Industry, Policy, Economy
    """
    valid_tags = ["Weather", "Industry", "Policy", "Economy"]
    if tag not in valid_tags:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid tag. Must be one of: {valid_tags}"
        )
    
    return await list_articles(
        page=page,
        page_size=page_size,
<<<<<<< HEAD
        branch_id=None,
        source_id=None,
        tag=tag,
        status=None,
        local_first=True,
=======
        tag=tag,
>>>>>>> origin/calvin
        db=db,
    )


<<<<<<< HEAD
@router.get("/{article_id}", response_model=ArticleResponse)
async def get_article(article_id: int, db: Session = Depends(get_db)):
    """Get article by ID."""
    article = db.get(Article, article_id)
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return ArticleResponse.model_validate(article)
=======
@router.get("/pending-summary", response_model=List[ArticleResponse])
async def get_pending_summary_articles(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Get articles pending LLM summarization."""
    query = (
        select(Article)
        .where(Article.summary_status == SummaryStatus.PENDING)
        .where(Article.scrape_status == ScrapeStatus.DONE)
        .order_by(Article.scraped_at.desc())
        .limit(limit)
    )
    
    articles = db.execute(query).scalars().all()
    return [ArticleResponse.model_validate(a) for a in articles]
>>>>>>> origin/calvin
