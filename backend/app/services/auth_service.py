from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.repositories.user_repository import (
    get_user_by_email,
    create_user
)
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token
)

def register_user(db: Session, name: str, email: str, password: str):
    existing_user = get_user_by_email(db, email)

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    password_hash = hash_password(password)

    user = create_user(
        db,
        name,
        email,
        password_hash
    )

    return user

def login_user(db: Session, email: str, password: str):
    user = get_user_by_email(db, email)

    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    access_token = create_access_token(user.id)

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
