from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.group_repository import (
    create_group,
    get_group_by_id,
    get_user_groups,
    add_group_member,
    remove_group_member,
    is_group_member
)
from app.repositories.user_repository import get_user_by_id

def create_user_group(
    db: Session,
    name: str,
    description: str | None,
    user_id: int
):
    group = create_group(
        db,
        name,
        description,
        user_id
    )

    add_group_member(db, group.id, user_id)

    return group

def get_my_groups(db: Session, user_id: int):
    return get_user_groups(db, user_id)

def get_group_details(db: Session, group_id: int, user_id: int):
    group = get_group_by_id(db, group_id)

    if not group or not is_group_member(db, group_id, user_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    return group

def add_member_to_group(
    db: Session,
    group_id: int,
    new_user_id: int,
    current_user_id: int
):
    group = get_group_details(db, group_id, current_user_id)

    user = get_user_by_id(db, new_user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if is_group_member(db, group_id, new_user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already a group member"
        )

    return add_group_member(db, group_id, new_user_id)

def remove_member_from_group(
    db: Session,
    group_id: int,
    member_id: int,
    current_user_id: int
):
    get_group_details(db, group_id, current_user_id)

    if member_id == current_user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove yourself from the group"
        )

    member = remove_group_member(db, group_id, member_id)

    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group member not found"
        )

    return member
