from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.auth import UserCreate, UserLogin
from app.schemas.user import UserResponse
from app.services.auth_service import register_user, login_user


router = APIRouter()

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, db: Session = Depends(get_db)):
    return register_user(
        db,
        data.name,
        data.email,
        data.password
    )

@router.post("/login")
def login(data: UserLogin, db: Session = Depends(get_db)):
    return login_user(
        db,
        data.email,
        data.password
    )
