import logging
import asyncio
from app.database.session import SessionLocal
from app.models import User, Job, JobMatch, Application, TelegramConnection, Notification
from app.services.job_service import JobCollectionManager
from app.ai.matcher import compute_hybrid_match
from app.bot.telegram_bot import telegram_bot_manager

logger = logging.getLogger(__name__)

class MatchingService:
    @staticmethod
    def run_matching_for_user(user_id: int, db_session) -> int:
        user = db_session.query(User).filter(User.id == user_id).first()
        if not user or not user.profile:
            return 0

        profile = user.profile
        cand_skills = [s.name for s in profile.skills]
        if profile.raw_skills:
            cand_skills.extend([s.strip() for s in profile.raw_skills.split(",") if s.strip()])
        cand_skills = list(set(cand_skills))

        cand_text_components = [
            profile.title or "",
            profile.bio or "",
            profile.preferred_roles or "",
            "Skills: " + ", ".join(cand_skills),
            profile.resume_text or ""
        ]
        candidate_text = " ".join([c for c in cand_text_components if c])

        excluded_job_ids = db_session.query(Application.job_id).filter(
            Application.user_id == user_id,
            Application.status.in_(["applied", "dismissed", "rejected"])
        ).all()
        excluded_ids = {item[0] for item in excluded_job_ids}

        jobs = db_session.query(Job).filter(Job.is_active == True).all()
        matched_count = 0

        for job in jobs:
            if job.id in excluded_ids:
                continue

            job_skills_list = [s.name for s in job.skills]
            match_res = compute_hybrid_match(
                candidate_profile_text=candidate_text,
                candidate_skills=cand_skills,
                preferred_roles=profile.preferred_roles,
                candidate_title=profile.title,
                preferred_locations=profile.preferred_locations,
                candidate_employment_type=profile.employment_type,
                job_title=job.title,
                job_description=job.description,
                job_skills=job_skills_list,
                job_location=job.location
            )

            existing_match = db_session.query(JobMatch).filter(
                JobMatch.user_id == user_id,
                JobMatch.job_id == job.id
            ).first()

            if existing_match:
                existing_match.score = match_res["score"]
                existing_match.semantic_score = match_res["semantic_score"]
                existing_match.skill_score = match_res["skill_score"]
                existing_match.role_score = match_res["role_score"]
                existing_match.location_score = match_res["location_score"]
                existing_match.explanation = match_res["explanation"]
            else:
                new_match = JobMatch(
                    user_id=user_id,
                    job_id=job.id,
                    score=match_res["score"],
                    semantic_score=match_res["semantic_score"],
                    skill_score=match_res["skill_score"],
                    role_score=match_res["role_score"],
                    location_score=match_res["location_score"],
                    explanation=match_res["explanation"],
                    notified=False
                )
                db_session.add(new_match)
                matched_count += 1

        db_session.commit()
        return matched_count

    @staticmethod
    def run_matching_for_all(db_session):
        users = db_session.query(User).filter(User.is_active == True).all()
        total_matched = 0
        for u in users:
            total_matched += MatchingService.run_matching_for_user(u.id, db_session)
        return total_matched

def daily_job_pipeline():
    logger.info("Executing scheduled daily job pipeline...")
    db = SessionLocal()
    try:
        collector = JobCollectionManager()
        stats = collector.collect_all_jobs(db)
        logger.info(f"Daily pipeline fetched: {stats}")

        MatchingService.run_matching_for_all(db)

        telegram_users = db.query(TelegramConnection).filter(
            TelegramConnection.is_verified == True,
            TelegramConnection.daily_alerts_enabled == True,
            TelegramConnection.chat_id.isnot(None)
        ).all()

        for conn in telegram_users:
            user = db.query(User).filter(User.id == conn.user_id).first()
            if not user:
                continue

            top_matches = db.query(JobMatch).filter(
                JobMatch.user_id == user.id,
                JobMatch.score >= 50.0
            ).order_by(JobMatch.score.desc()).limit(5).all()

            if top_matches:
                msg = telegram_bot_manager.format_top_jobs_message(user.full_name or "Friend", top_matches)
                try:
                    loop = asyncio.get_event_loop()
                except RuntimeError:
                    loop = asyncio.new_event_loop()
                    asyncio.set_event_loop(loop)

                sent = loop.run_until_complete(telegram_bot_manager.send_message(conn.chat_id, msg))
                if sent:
                    for m in top_matches:
                        m.notified = True
                    
                    notif = Notification(
                        user_id=user.id,
                        channel="telegram",
                        title="Daily Top 5 Recommendations",
                        message=f"Dispatched {len(top_matches)} top jobs with highest match score {top_matches[0].score}%",
                        sent_status="sent"
                    )
                    db.add(notif)
                    db.commit()

    except Exception as e:
        logger.error(f"Error in daily_job_pipeline: {e}")
        db.rollback()
    finally:
        db.close()

# Safe scheduler initialization with optional apscheduler fallback
scheduler = None
try:
    from apscheduler.schedulers.background import BackgroundScheduler
    scheduler = BackgroundScheduler()
except ImportError:
    pass

def start_scheduler():
    global scheduler
    if scheduler and not scheduler.running:
        scheduler.add_job(daily_job_pipeline, 'cron', hour=9, minute=0, id='daily_job_pipeline', replace_existing=True)
        scheduler.start()
        logger.info("APScheduler initialized and running.")
    else:
        logger.info("Scheduler ready (cron triggered via API or scheduled task).")

def stop_scheduler():
    global scheduler
    if scheduler and scheduler.running:
        scheduler.shutdown()
