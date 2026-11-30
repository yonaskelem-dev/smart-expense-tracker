from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.invitation import GroupInvitation

def create_invitation(
    db: Session,
    group_id: int,
    inviter_user_id: int,
    invited_user_id: int
) -> GroupInvitation:
    invitation = GroupInvitation(
        group_id=group_id,
        inviter_user_id=inviter_user_id,
        invited_user_id=invited_user_id,
        status="pending"
    )
    db.add(invitation)
    db.commit()
    db.refresh(invitation)
    return invitation

def get_invitation_by_id(db: Session, invitation_id: int) -> GroupInvitation | None:
    return db.query(GroupInvitation).filter(GroupInvitation.id == invitation_id).first()

def get_pending_invitation(
    db: Session,
    group_id: int,
    invited_user_id: int
) -> GroupInvitation | None:
    return db.query(GroupInvitation).filter(
        GroupInvitation.group_id == group_id,
        GroupInvitation.invited_user_id == invited_user_id,
        GroupInvitation.status == "pending"
    ).first()

def get_invitations_for_user(
    db: Session,
    user_id: int,
    status: str = "pending"
) -> list[GroupInvitation]:
    query = db.query(GroupInvitation).filter(
        GroupInvitation.invited_user_id == user_id
    )
    if status:
        query = query.filter(GroupInvitation.status == status)
    return query.order_by(GroupInvitation.created_at.desc()).all()

def get_group_invitations(
    db: Session,
    group_id: int,
    status: str = "pending"
) -> list[GroupInvitation]:
    query = db.query(GroupInvitation).filter(
        GroupInvitation.group_id == group_id
    )
    if status:
        query = query.filter(GroupInvitation.status == status)
    return query.order_by(GroupInvitation.created_at.desc()).all()

def update_invitation_status(
    db: Session,
    invitation: GroupInvitation,
    status: str
) -> GroupInvitation:
    invitation.status = status
    invitation.responded_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(invitation)
    return invitation
