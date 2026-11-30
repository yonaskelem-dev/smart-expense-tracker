
from sqlalchemy.orm import Session
from app.models.group import Group
from app.models.group_member import GroupMember

def create_group(db: Session, name: str, description: str | None, created_by: int):
    try:
        group = Group(
            name=name,
            description=description,
            created_by=created_by
        )

        db.add(group)
        db.commit()
        db.refresh(group)

        return group

    except Exception:
        db.rollback()
        raise


def get_group_by_id(db: Session, group_id: int):
    return db.query(Group).filter(
        Group.id == group_id
    ).first()


def get_user_groups(db: Session, user_id: int):
    return (
        db.query(Group)
        .join(GroupMember, Group.id == GroupMember.group_id)
        .filter(GroupMember.user_id == user_id)
        .all()
    )

def get_group_members(db: Session, group_id: int):
    return db.query(GroupMember).filter(
        GroupMember.group_id == group_id
    ).all()

def add_group_member(db: Session, group_id: int, user_id: int):
    try:
        member = GroupMember(
            group_id=group_id,
            user_id=user_id
        )

        db.add(member)
        db.commit()
        db.refresh(member)

        return member

    except Exception:
        db.rollback()
        raise

def remove_group_member(db: Session, group_id: int, user_id: int):
    try:
        member = (
            db.query(GroupMember)
            .filter(
                GroupMember.group_id == group_id,
                GroupMember.user_id == user_id
            )
            .first()
        )

        if member:
            db.delete(member)
            db.commit()

        return member

    except Exception:
        db.rollback()
        raise

def is_group_member(db: Session, group_id: int, user_id: int):
    return (
        db.query(GroupMember)
        .filter(
            GroupMember.group_id == group_id,
            GroupMember.user_id == user_id
        )
        .first()
    ) is not None
