from sqlalchemy.orm import Session
from app.models.user import User

def get_user_by_email(db: Session, email: str):
    return db.query(User).filter(User.email == email).first()

def get_user_by_id(db: Session, user_id: int):
    return db.query(User).filter(User.id == user_id).first()

def create_user(db: Session, name: str, email: str, password_hash: str):
    user = User(
        name=name,
        email=email,
        password_hash=password_hash
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user

def update_user(db: Session, user: User, name: str | None = None, password_hash: str | None = None):
    if name is not None:
        user.name = name
    if password_hash is not None:
        user.password_hash = password_hash

    db.commit()
    db.refresh(user)

    return user

