from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import User, CandidateProfile, TelegramConnection
from app.schemas import UserCreate, UserResponse, Token, UserLogin
from app.utils.security import verify_password, get_password_hash, create_access_token
from app.api.deps import get_current_user
import random
import string

router = APIRouter(prefix="/auth", tags=["Authentication"])

def generate_verification_code() -> str:
    return "".join(random.choices(string.digits, k=6))

@router.post("/register", response_model=UserResponse)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    new_user = User(
        email=user_in.email,
        full_name=user_in.full_name or user_in.email.split("@")[0],
        hashed_password=get_password_hash(user_in.password),
        is_active=True
    )
    db.add(new_user)
    db.flush()

    # Create associated empty profile
    profile = CandidateProfile(
        user_id=new_user.id,
        title="Software Engineer",
        experience_years=1.0,
        employment_type="Full-time",
        preferred_locations="Remote"
    )
    db.add(profile)

    # Create associated Telegram connection with verification code
    tg = TelegramConnection(
        user_id=new_user.id,
        verification_code=generate_verification_code(),
        daily_alerts_enabled=True
    )
    db.add(tg)

    db.commit()
    db.refresh(new_user)
    return new_user

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Account is disabled")

    access_token = create_access_token(subject=user.id)
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/token", response_model=Token)
def login_form(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(subject=user.id)
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)):
    return current_user
