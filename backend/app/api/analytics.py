from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.models import Job, JobMatch, Application, User, Skill
from app.schemas import DashboardAnalytics, JobMatchResponse, JobResponse
from app.api.deps import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/dashboard", response_model=DashboardAnalytics)
def get_dashboard_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Total jobs in database
    total_jobs = db.query(Job).filter(Job.is_active == True).count()

    # Matches for this user
    user_matches = db.query(JobMatch).filter(JobMatch.user_id == current_user.id).all()
    matching_jobs_count = len(user_matches)

    # Calculate average score
    avg_score = 0.0
    if user_matches:
        avg_score = round(sum(m.score for m in user_matches) / len(user_matches), 1)

    # Applications stats
    apps = db.query(Application).filter(Application.user_id == current_user.id).all()
    total_apps = len(apps)
    applied_count = sum(1 for a in apps if a.status == "applied")
    saved_count = sum(1 for a in apps if a.status == "saved")
    interview_count = sum(1 for a in apps if a.status in ["shortlisted", "interview"])

    # Top 5 recommended jobs
    top_matches = db.query(JobMatch).filter(
        JobMatch.user_id == current_user.id
    ).order_by(JobMatch.score.desc()).limit(5).all()

    # Recent jobs
    recent_jobs = db.query(Job).filter(Job.is_active == True).order_by(Job.created_at.desc()).limit(5).all()

    # Skill demand chart (top skills across all jobs)
    top_skills = db.query(Skill.name, func.count(Job.id).label("cnt")).join(Job.skills).group_by(Skill.name).order_by(func.count(Job.id).desc()).limit(7).all()
    skill_demand_chart = {s[0]: s[1] for s in top_skills}
    if not skill_demand_chart:
        skill_demand_chart = {"Python": 5, "FastAPI": 4, "React": 3, "Docker": 3, "AWS": 2}

    # Match distribution
    dist = {"90-100%": 0, "75-89%": 0, "50-74%": 0, "< 50%": 0}
    for m in user_matches:
        if m.score >= 90:
            dist["90-100%"] += 1
        elif m.score >= 75:
            dist["75-89%"] += 1
        elif m.score >= 50:
            dist["50-74%"] += 1
        else:
            dist["< 50%"] += 1

    return {
        "total_jobs": total_jobs,
        "matching_jobs_count": matching_jobs_count,
        "applications_count": total_apps,
        "applied_count": applied_count,
        "saved_count": saved_count,
        "interview_count": interview_count,
        "average_match_score": avg_score,
        "top_recommended_jobs": top_matches,
        "recent_jobs": recent_jobs,
        "skill_demand_chart": skill_demand_chart,
        "match_distribution_chart": dist
    }
