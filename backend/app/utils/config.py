import os
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PROJECT_NAME: str = os.getenv("PROJECT_NAME", "AI Job Alert & Personalized Recommendation Agent")
    API_V1_STR: str = os.getenv("API_V1_STR", "/api/v1")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production-secure-hash")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24)))

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./job_alert.db")

    # Telegram
    TELEGRAM_BOT_TOKEN: Optional[str] = os.getenv("TELEGRAM_BOT_TOKEN", None)

    # AI Matching Model and Weights
    EMBEDDING_MODEL_NAME: str = os.getenv("EMBEDDING_MODEL_NAME", "sentence-transformers/all-MiniLM-L6-v2")
    SIMILARITY_WEIGHT: float = float(os.getenv("SIMILARITY_WEIGHT", "0.50"))
    SKILLS_WEIGHT: float = float(os.getenv("SKILLS_WEIGHT", "0.30"))
    ROLE_WEIGHT: float = float(os.getenv("ROLE_WEIGHT", "0.10"))
    LOCATION_WEIGHT: float = float(os.getenv("LOCATION_WEIGHT", "0.10"))

    # Optional Email
    SMTP_HOST: Optional[str] = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: Optional[str] = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: Optional[str] = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "alerts@jobagent.ai")
    EMAIL_NOTIFICATIONS_ENABLED: bool = os.getenv("EMAIL_NOTIFICATIONS_ENABLED", "False").lower() in ("true", "1")

    # Optional LLM
    GROQ_API_KEY: Optional[str] = os.getenv("GROQ_API_KEY", "")

settings = Settings()
