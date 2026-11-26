from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    exp: Optional[int] = None

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Skill Schema
class SkillResponse(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True

# Profile Schemas
class ProfileUpdate(BaseModel):
    title: Optional[str] = None
    bio: Optional[str] = None
    experience_years: Optional[float] = 0.0
    preferred_roles: Optional[str] = None
    preferred_locations: Optional[str] = None
    employment_type: Optional[str] = "Full-time"
    min_salary: Optional[float] = None
    raw_skills: Optional[str] = None

class ProfileResponse(BaseModel):
    id: int
    user_id: int
    title: Optional[str] = None
    bio: Optional[str] = None
    experience_years: float = 0.0
    preferred_roles: Optional[str] = None
    preferred_locations: Optional[str] = None
    employment_type: Optional[str] = "Full-time"
    min_salary: Optional[float] = None
    raw_skills: Optional[str] = None
    resume_file_path: Optional[str] = None
    skills: List[SkillResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Job Schemas
class JobBase(BaseModel):
    title: str
    company: str
    location: Optional[str] = "Remote"
    description: str
    salary_range: Optional[str] = None
    experience_level: Optional[str] = None
    employment_type: Optional[str] = "Full-time"
    url: str
    source: Optional[str] = "manual"

class JobCreate(JobBase):
    skills: Optional[List[str]] = []

class JobResponse(JobBase):
    id: int
    source_id: Optional[str] = None
    is_active: bool
    published_at: datetime
    created_at: datetime
    skills: List[SkillResponse] = []

    class Config:
        from_attributes = True

# Job Match Schemas
class JobMatchResponse(BaseModel):
    id: int
    job: JobResponse
    score: float
    semantic_score: float
    skill_score: float
    role_score: float
    location_score: float
    explanation: Optional[str] = None
    notified: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Application Schemas
class ApplicationCreate(BaseModel):
    job_id: int
    status: Optional[str] = "saved" # saved, applied, shortlisted, rejected, dismissed
    notes: Optional[str] = None

class ApplicationUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None

class ApplicationResponse(BaseModel):
    id: int
    user_id: int
    job_id: int
    status: str
    notes: Optional[str] = None
    applied_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    job: JobResponse

    class Config:
        from_attributes = True

# Telegram Schemas
class TelegramConnectRequest(BaseModel):
    chat_id: Optional[str] = None
    telegram_username: Optional[str] = None

class TelegramStatusResponse(BaseModel):
    is_connected: bool
    chat_id: Optional[str] = None
    telegram_username: Optional[str] = None
    verification_code: Optional[str] = None
    daily_alerts_enabled: bool = True
    bot_username: Optional[str] = None

# Notification Schemas
class NotificationResponse(BaseModel):
    id: int
    channel: str
    title: str
    message: str
    is_read: bool
    sent_status: str
    created_at: datetime

    class Config:
        from_attributes = True

class NotificationPreferencesUpdate(BaseModel):
    daily_alerts_enabled: bool
    preferred_alert_time: Optional[str] = "09:00"
    email_enabled: Optional[bool] = False

# Dashboard Analytics Schema
class DashboardAnalytics(BaseModel):
    total_jobs: int
    matching_jobs_count: int
    applications_count: int
    applied_count: int
    saved_count: int
    interview_count: int
    average_match_score: float
    top_recommended_jobs: List[JobMatchResponse]
    recent_jobs: List[JobResponse]
    skill_demand_chart: Dict[str, int]
    match_distribution_chart: Dict[str, int]
