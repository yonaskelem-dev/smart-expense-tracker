from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.group import GroupCreate, GroupResponse
from app.schemas.invitation import InvitationCreate, InvitationResponse
from app.services.group_service import (
    create_user_group,
    get_my_groups,
    get_group_details,
    add_member_to_group,
    remove_member_from_group
)
from app.services import invitation_service


router = APIRouter()

@router.post("/", response_model=GroupResponse, status_code=status.HTTP_201_CREATED)
def create_new_group(
    data: GroupCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_user_group(
        db,
        data.name,
        data.description,
        current_user.id
    )

@router.get("/", response_model=list[GroupResponse])
def get_groups(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_my_groups(db, current_user.id)

@router.get("/{group_id}", response_model=GroupResponse)
def get_group(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_group_details(db, group_id, current_user.id)

@router.post("/{group_id}/members", status_code=status.HTTP_201_CREATED)
def add_member(
    group_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return add_member_to_group(
        db,
        group_id,
        user_id,
        current_user.id
    )

@router.delete("/{group_id}/members/{user_id}")
def remove_member(
    group_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return remove_member_from_group(
        db,
        group_id,
        user_id,
        current_user.id
    )

@router.post("/{group_id}/invitations", response_model=InvitationResponse, status_code=status.HTTP_201_CREATED)
def invite_member_by_email(
    group_id: int,
    data: InvitationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send an invitation using an email address."""
    return invitation_service.send_group_invitation(
        db,
        group_id=group_id,
        invitee_email=data.email,
        current_user_id=current_user.id
    )

@router.get("/{group_id}/invitations", response_model=list[InvitationResponse])
def get_group_pending_invitations_endpoint(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get pending invitations sent for this group."""
    return invitation_service.get_group_pending_invitations(
        db,
        group_id=group_id,
        current_user_id=current_user.id
    )

@router.delete("/{group_id}/invitations/{invitation_id}")
def cancel_group_invitation_endpoint(
    group_id: int,
    invitation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Cancel a pending group invitation."""
    return invitation_service.cancel_invitation(
        db,
        group_id=group_id,
        invitation_id=invitation_id,
        current_user_id=current_user.id
    )
