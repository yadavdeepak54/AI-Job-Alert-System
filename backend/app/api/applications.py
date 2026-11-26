import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database.session import get_db
from app.models import Application, Job, User
from app.schemas import ApplicationCreate, ApplicationUpdate, ApplicationResponse
from app.api.deps import get_current_user

router = APIRouter(prefix="/applications", tags=["Applications"])

@router.get("", response_model=List[ApplicationResponse])
def get_applications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Application).filter(Application.user_id == current_user.id).order_by(Application.updated_at.desc()).all()

@router.post("", response_model=ApplicationResponse)
def create_or_update_application(
    app_in: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    job = db.query(Job).filter(Job.id == app_in.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    existing = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.job_id == app_in.job_id
    ).first()

    if existing:
        existing.status = app_in.status or existing.status
        if app_in.notes is not None:
            existing.notes = app_in.notes
        if app_in.status == "applied" and not existing.applied_date:
            existing.applied_date = datetime.datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return existing

    new_app = Application(
        user_id=current_user.id,
        job_id=app_in.job_id,
        status=app_in.status or "saved",
        notes=app_in.notes,
        applied_date=datetime.datetime.utcnow() if app_in.status == "applied" else None
    )
    db.add(new_app)
    db.commit()
    db.refresh(new_app)
    return new_app

@router.put("/{app_id}", response_model=ApplicationResponse)
def update_application(
    app_id: int,
    app_update: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    app_record = db.query(Application).filter(
        Application.id == app_id,
        Application.user_id == current_user.id
    ).first()

    if not app_record:
        raise HTTPException(status_code=404, detail="Application record not found")

    if app_update.status:
        app_record.status = app_update.status
        if app_update.status == "applied" and not app_record.applied_date:
            app_record.applied_date = datetime.datetime.utcnow()
    if app_update.notes is not None:
        app_record.notes = app_update.notes

    db.commit()
    db.refresh(app_record)
    return app_record
