from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.session import get_db
from app.models import Job, JobMatch, User
from app.schemas import JobResponse, JobMatchResponse, JobCreate
from app.api.deps import get_current_user
from app.services.job_service import JobCollectionManager, compute_dedup_hash
from app.scheduler.scheduler import MatchingService

router = APIRouter(prefix="/jobs", tags=["Jobs"])

@router.get("", response_model=List[JobResponse])
def get_jobs(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    location: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Job).filter(Job.is_active == True)
    if search:
        query = query.filter((Job.title.ilike(f"%{search}%")) | (Job.description.ilike(f"%{search}%")) | (Job.company.ilike(f"%{search}%")))
    if location:
        query = query.filter(Job.location.ilike(f"%{location}%"))
    
    return query.order_by(Job.created_at.desc()).offset(skip).limit(limit).all()

@router.get("/recommended", response_model=List[JobMatchResponse])
def get_recommended_jobs(
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    matches = db.query(JobMatch).filter(
        JobMatch.user_id == current_user.id
    ).order_by(JobMatch.score.desc()).limit(limit).all()

    # If no matches exist, run match generation
    if not matches:
        MatchingService.run_matching_for_user(current_user.id, db)
        matches = db.query(JobMatch).filter(
            JobMatch.user_id == current_user.id
        ).order_by(JobMatch.score.desc()).limit(limit).all()

    return matches

@router.get("/top5", response_model=List[JobMatchResponse])
def get_top5_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    matches = db.query(JobMatch).filter(
        JobMatch.user_id == current_user.id
    ).order_by(JobMatch.score.desc()).limit(5).all()

    if not matches:
        MatchingService.run_matching_for_user(current_user.id, db)
        matches = db.query(JobMatch).filter(
            JobMatch.user_id == current_user.id
        ).order_by(JobMatch.score.desc()).limit(5).all()

    return matches

@router.get("/{job_id}", response_model=JobResponse)
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.post("/fetch")
def trigger_fetch_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Manually triggers job collection from external public APIs and sample feed."""
    collector = JobCollectionManager()
    stats = collector.collect_all_jobs(db)
    # Refresh matches for user
    MatchingService.run_matching_for_user(current_user.id, db)
    return {"message": "Job collection completed successfully", "stats": stats}
