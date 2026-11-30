from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.invitation import InvitationResponse
from app.services import invitation_service

router = APIRouter()

@router.get("/", response_model=list[InvitationResponse])
def get_my_invitations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get invitations received by the logged-in user."""
    return invitation_service.get_user_invitations(db, current_user.id)

@router.post("/{invitation_id}/accept")
def accept_invitation_endpoint(
    invitation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Accept an invitation to join a group."""
    return invitation_service.accept_invitation(db, invitation_id, current_user.id)

@router.post("/{invitation_id}/decline")
def decline_invitation_endpoint(
    invitation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Decline an invitation to join a group."""
    return invitation_service.decline_invitation(db, invitation_id, current_user.id)
