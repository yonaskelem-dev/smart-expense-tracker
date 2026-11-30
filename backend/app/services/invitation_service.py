from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.repositories import invitation_repository
from app.repositories.group_repository import (
    get_group_by_id,
    is_group_member,
    add_group_member
)
from app.repositories.user_repository import get_user_by_email, get_user_by_id
from app.services.email_service import send_invitation_email

def send_group_invitation(
    db: Session,
    group_id: int,
    invitee_email: str,
    current_user_id: int
):
    # 1. Group exists check
    group = get_group_by_id(db, group_id)
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # 2. Authorization check: caller must be an existing group member
    if not is_group_member(db, group_id, current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only group members can invite new participants"
        )

    inviter = get_user_by_id(db, current_user_id)

    # 3. Check whether the email belongs to an existing registered user
    normalized_email = invitee_email.lower().strip()
    invited_user = get_user_by_email(db, normalized_email)
    if not invited_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No registered user found with email '{invitee_email}'. The user must register first before being invited."
        )

    # 4. Check if user is inviting themselves
    if invited_user.id == current_user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot invite yourself to a group"
        )

    # 5. Prevent invitations to existing group members
    if is_group_member(db, group_id, invited_user.id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"'{invited_user.name}' ({invitee_email}) is already a member of this group"
        )

    # 6. Prevent duplicate pending invitations
    existing_invite = invitation_repository.get_pending_invitation(
        db, group_id, invited_user.id
    )
    if existing_invite:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A pending invitation has already been sent to '{invitee_email}'"
        )

    # 7. Create invitation
    invitation = invitation_repository.create_invitation(
        db,
        group_id=group_id,
        inviter_user_id=current_user_id,
        invited_user_id=invited_user.id
    )

    # 8. Send notification email
    send_invitation_email(
        invitee_email=invited_user.email,
        inviter_name=inviter.name,
        group_name=group.name,
        invitation_id=invitation.id
    )

    return {
        "id": invitation.id,
        "group_id": group.id,
        "group_name": group.name,
        "group_description": group.description,
        "inviter_user_id": current_user_id,
        "inviter_name": inviter.name,
        "invited_user_id": invited_user.id,
        "invited_user_name": invited_user.name,
        "invited_user_email": invited_user.email,
        "status": invitation.status,
        "created_at": invitation.created_at,
        "responded_at": invitation.responded_at
    }

def get_user_invitations(db: Session, current_user_id: int):
    invitations = invitation_repository.get_invitations_for_user(
        db, current_user_id, status="pending"
    )
    results = []
    for inv in invitations:
        grp = get_group_by_id(db, inv.group_id)
        inviter = get_user_by_id(db, inv.inviter_user_id)
        invited = get_user_by_id(db, inv.invited_user_id)
        results.append({
            "id": inv.id,
            "group_id": inv.group_id,
            "group_name": grp.name if grp else "Unknown Group",
            "group_description": grp.description if grp else None,
            "inviter_user_id": inv.inviter_user_id,
            "inviter_name": inviter.name if inviter else "Unknown",
            "invited_user_id": inv.invited_user_id,
            "invited_user_name": invited.name if invited else "",
            "invited_user_email": invited.email if invited else "",
            "status": inv.status,
            "created_at": inv.created_at,
            "responded_at": inv.responded_at
        })
    return results

def get_group_pending_invitations(db: Session, group_id: int, current_user_id: int):
    if not is_group_member(db, group_id, current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a group member"
        )

    grp = get_group_by_id(db, group_id)
    if not grp:
        raise HTTPException(status_code=404, detail="Group not found")

    invitations = invitation_repository.get_group_invitations(db, group_id, status="pending")
    results = []
    for inv in invitations:
        inviter = get_user_by_id(db, inv.inviter_user_id)
        invited = get_user_by_id(db, inv.invited_user_id)
        results.append({
            "id": inv.id,
            "group_id": inv.group_id,
            "group_name": grp.name,
            "group_description": grp.description,
            "inviter_user_id": inv.inviter_user_id,
            "inviter_name": inviter.name if inviter else "Unknown",
            "invited_user_id": inv.invited_user_id,
            "invited_user_name": invited.name if invited else "",
            "invited_user_email": invited.email if invited else "",
            "status": inv.status,
            "created_at": inv.created_at,
            "responded_at": inv.responded_at
        })
    return results

def accept_invitation(db: Session, invitation_id: int, current_user_id: int):
    invitation = invitation_repository.get_invitation_by_id(db, invitation_id)
    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found"
        )

    # Security: Only the invited user can accept
    if invitation.invited_user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to respond to this invitation"
        )

    # Only pending invitations can be accepted
    if invitation.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This invitation has already been {invitation.status}"
        )

    # Add user to group members
    if not is_group_member(db, invitation.group_id, current_user_id):
        add_group_member(db, invitation.group_id, current_user_id)

    # Update status to accepted
    invitation_repository.update_invitation_status(db, invitation, "accepted")
    group = get_group_by_id(db, invitation.group_id)

    return {
        "message": f"Invitation accepted. You are now a member of '{group.name if group else 'the group'}'!",
        "group_id": invitation.group_id
    }

def decline_invitation(db: Session, invitation_id: int, current_user_id: int):
    invitation = invitation_repository.get_invitation_by_id(db, invitation_id)
    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found"
        )

    # Security: Only the invited user can decline
    if invitation.invited_user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to respond to this invitation"
        )

    # Only pending invitations can be declined
    if invitation.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This invitation has already been {invitation.status}"
        )

    # Update status to declined (do not add to group members!)
    invitation_repository.update_invitation_status(db, invitation, "declined")

    return {
        "message": "Invitation declined."
    }

def cancel_invitation(db: Session, group_id: int, invitation_id: int, current_user_id: int):
    if not is_group_member(db, group_id, current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a group member"
        )

    invitation = invitation_repository.get_invitation_by_id(db, invitation_id)
    if not invitation or invitation.group_id != group_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found"
        )

    if invitation.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a non-pending invitation"
        )

    invitation_repository.update_invitation_status(db, invitation, "declined")
    return {"message": "Invitation cancelled."}
