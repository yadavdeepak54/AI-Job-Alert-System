import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import User, CandidateProfile, Skill
from app.schemas import ProfileResponse, ProfileUpdate
from app.api.deps import get_current_user
from app.utils.resume_parser import extract_text_from_pdf, extract_skills_from_text
from app.scheduler.scheduler import MatchingService

router = APIRouter(prefix="/profile", tags=["Candidate Profile"])

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.get("", response_model=ProfileResponse)
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = current_user.profile
    if not profile:
        profile = CandidateProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile

@router.put("", response_model=ProfileResponse)
def update_profile(
    profile_in: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = current_user.profile
    if not profile:
        profile = CandidateProfile(user_id=current_user.id)
        db.add(profile)
        db.flush()

    for field, value in profile_in.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)

    # Sync parsed skills with Skill database model
    if profile_in.raw_skills:
        skill_names = [s.strip() for s in profile_in.raw_skills.split(",") if s.strip()]
        new_skills = []
        for name in skill_names:
            skill = db.query(Skill).filter(Skill.name.ilike(name)).first()
            if not skill:
                skill = Skill(name=name.title())
                db.add(skill)
                db.flush()
            new_skills.append(skill)
        profile.skills = new_skills

    db.commit()
    db.refresh(profile)

    # Trigger re-matching in background
    MatchingService.run_matching_for_user(current_user.id, db)
    return profile

@router.post("/resume", response_model=ProfileResponse)
def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    file_location = os.path.join(UPLOAD_DIR, f"user_{current_user.id}_{file.filename}")
    with open(file_location, "wb+") as file_object:
        shutil.copyfileobj(file.file, file_object)

    # Extract text and skills from uploaded PDF
    extracted_text = extract_text_from_pdf(file_location)
    identified_skills = extract_skills_from_text(extracted_text)

    profile = current_user.profile
    if not profile:
        profile = CandidateProfile(user_id=current_user.id)
        db.add(profile)
        db.flush()

    profile.resume_file_path = file_location
    profile.resume_text = extracted_text[:10000] # store preview / text

    # Merge identified skills
    existing_skills_list = [s.name for s in profile.skills]
    all_skills = list(set(existing_skills_list + identified_skills))
    
    skill_objects = []
    for s_name in all_skills:
        skill = db.query(Skill).filter(Skill.name.ilike(s_name)).first()
        if not skill:
            skill = Skill(name=s_name.title())
            db.add(skill)
            db.flush()
        skill_objects.append(skill)
        
    profile.skills = skill_objects
    profile.raw_skills = ", ".join(all_skills)

    db.commit()
    db.refresh(profile)

    # Re-run AI matching immediately with fresh resume
    MatchingService.run_matching_for_user(current_user.id, db)
    return profile
