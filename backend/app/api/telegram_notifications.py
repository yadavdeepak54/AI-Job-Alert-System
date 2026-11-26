from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database.session import get_db
from app.models import TelegramConnection, Notification, User
from app.schemas import (
    TelegramConnectRequest, TelegramStatusResponse,
    NotificationResponse, NotificationPreferencesUpdate
)
from app.api.deps import get_current_user
import random
import string

router = APIRouter(tags=["Telegram & Notifications"])

@router.get("/telegram/status", response_model=TelegramStatusResponse)
def get_telegram_status(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    tg = current_user.telegram_connection
    if not tg:
        code = "".join(random.choices(string.digits, k=6))
        tg = TelegramConnection(user_id=current_user.id, verification_code=code)
        db.add(tg)
        db.commit()
        db.refresh(tg)

    return {
        "is_connected": bool(tg.is_verified and tg.chat_id),
        "chat_id": tg.chat_id,
        "telegram_username": tg.telegram_username,
        "verification_code": tg.verification_code,
        "daily_alerts_enabled": tg.daily_alerts_enabled,
        "bot_username": "AiJobAlertAgentBot"
    }

@router.post("/telegram/connect", response_model=TelegramStatusResponse)
def connect_telegram(
    req: TelegramConnectRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    tg = current_user.telegram_connection
    if not tg:
        tg = TelegramConnection(user_id=current_user.id)
        db.add(tg)
        db.flush()

    if req.chat_id:
        tg.chat_id = req.chat_id
        tg.is_verified = True
    if req.telegram_username:
        tg.telegram_username = req.telegram_username

    db.commit()
    db.refresh(tg)
    return {
        "is_connected": bool(tg.is_verified and tg.chat_id),
        "chat_id": tg.chat_id,
        "telegram_username": tg.telegram_username,
        "verification_code": tg.verification_code,
        "daily_alerts_enabled": tg.daily_alerts_enabled,
        "bot_username": "AiJobAlertAgentBot"
    }

@router.get("/notifications", response_model=List[NotificationResponse])
def get_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Notification).filter(Notification.user_id == current_user.id).order_by(Notification.created_at.desc()).limit(30).all()

@router.put("/notifications/preferences")
def update_preferences(
    prefs: NotificationPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    tg = current_user.telegram_connection
    if tg:
        tg.daily_alerts_enabled = prefs.daily_alerts_enabled
        if prefs.preferred_alert_time:
            tg.preferred_alert_time = prefs.preferred_alert_time
        db.commit()
    return {"message": "Preferences updated successfully"}
