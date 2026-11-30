import time
from fastapi import HTTPException
from app.database import SessionLocal
from app.repositories import group_repository
from app.services import auth_service, group_service, invitation_service, balance_service
from app.schemas.auth import UserCreate
from app.schemas.group import GroupCreate
from app.core.email_validator import validate_legitimate_email

def run_suite():
    print("=== STARTING FULL INVITATION WORKFLOW SERVICE & SECURITY TEST ===")
    db = SessionLocal()
    ts = int(time.time())

    try:
        # 1. Email validation tests
        print("Testing email validator...")
        is_val, _ = validate_legitimate_email("user@gmail.com")
        assert is_val is True
        is_val, _ = validate_legitimate_email("alice.dev@company.co")
        assert is_val is True
        
        is_val, err = validate_legitimate_email("user@123.com")
        assert is_val is False
        print(f"[PASS] Correctly rejected user@123.com: {err}")

        is_val, err = validate_legitimate_email("user@abc.xyzrandom")
        assert is_val is False
        print(f"[PASS] Correctly rejected user@abc.xyzrandom: {err}")

        # 2. Register Alice, Bob, Charlie
        alice = auth_service.register_user(
            db, name="Alice", email=f"alice_{ts}@gmail.com", password="Password123!"
        )
        print(f"[PASS] Registered Alice (ID #{alice.id})")

        bob = auth_service.register_user(
            db, name="Bob", email=f"bob_{ts}@gmail.com", password="Password123!"
        )
        print(f"[PASS] Registered Bob (ID #{bob.id})")

        charlie = auth_service.register_user(
            db, name="Charlie", email=f"charlie_{ts}@gmail.com", password="Password123!"
        )
        print(f"[PASS] Registered Charlie (ID #{charlie.id})")

        # 3. Alice creates a group
        group = group_service.create_user_group(
            db, name="Weekend Ski Trip", description="Cabin and lift tickets", user_id=alice.id
        )
        print(f"[PASS] Alice created group #{group.id} ('{group.name}')")

        # 4. Security: Non-group member cannot invite
        try:
            invitation_service.send_group_invitation(
                db, group_id=group.id, invitee_email=bob.email, current_user_id=charlie.id
            )
            assert False, "Charlie should not be allowed to invite"
        except HTTPException as e:
            assert e.status_code == 403
            print(f"[PASS] Blocked unauthorized inviter (Charlie): {e.detail}")

        # 5. Security: Cannot invite oneself
        try:
            invitation_service.send_group_invitation(
                db, group_id=group.id, invitee_email=alice.email, current_user_id=alice.id
            )
            assert False, "Alice should not be allowed to invite herself"
        except HTTPException as e:
            assert e.status_code == 400
            print(f"[PASS] Blocked self-invitation: {e.detail}")

        # 6. Unregistered email cannot be invited
        try:
            invitation_service.send_group_invitation(
                db, group_id=group.id, invitee_email=f"unregistered_{ts}@gmail.com", current_user_id=alice.id
            )
            assert False, "Unregistered email should return 404"
        except HTTPException as e:
            assert e.status_code == 404
            print(f"[PASS] Blocked unregistered email: {e.detail}")

        # 7. Alice invites Bob
        bob_inv = invitation_service.send_group_invitation(
            db, group_id=group.id, invitee_email=bob.email, current_user_id=alice.id
        )
        assert bob_inv["status"] == "pending"
        assert bob_inv["group_id"] == group.id
        assert bob_inv["invited_user_id"] == bob.id
        print(f"[PASS] Alice invited Bob successfully (Invitation #{bob_inv['id']})")

        # 8. Duplicate pending invitation blocked
        try:
            invitation_service.send_group_invitation(
                db, group_id=group.id, invitee_email=bob.email, current_user_id=alice.id
            )
            assert False, "Duplicate invitation should be blocked"
        except HTTPException as e:
            assert e.status_code == 400
            print(f"[PASS] Blocked duplicate invitation: {e.detail}")

        # 9. Bob sees his pending invitations
        bob_invitations = invitation_service.get_user_invitations(db, current_user_id=bob.id)
        assert len(bob_invitations) == 1
        assert bob_invitations[0]["id"] == bob_inv["id"]
        assert bob_invitations[0]["group_name"] == "Weekend Ski Trip"
        assert bob_invitations[0]["inviter_name"] == "Alice"
        print(f"[PASS] Bob queried invitations and found pending invitation #{bob_inv['id']}")

        # 10. Security: Charlie cannot accept Bob's invitation
        try:
            invitation_service.accept_invitation(db, invitation_id=bob_inv["id"], current_user_id=charlie.id)
            assert False, "Charlie should not be able to accept Bob's invitation"
        except HTTPException as e:
            assert e.status_code == 403
            print(f"[PASS] Blocked unauthorized acceptance by Charlie: {e.detail}")

        # 11. Bob accepts his invitation
        accept_res = invitation_service.accept_invitation(db, invitation_id=bob_inv["id"], current_user_id=bob.id)
        assert accept_res["group_id"] == group.id
        print(f"[PASS] Bob accepted invitation: {accept_res['message']}")

        # 12. Verify Bob is now an active group member
        assert group_repository.is_group_member(db, group.id, bob.id) is True
        assert group_repository.is_group_member(db, group.id, alice.id) is True
        print(f"[PASS] Bob confirmed as group member via is_group_member")

        # 13. Alice cannot invite Bob again because he is already a member
        try:
            invitation_service.send_group_invitation(
                db, group_id=group.id, invitee_email=bob.email, current_user_id=alice.id
            )
            assert False, "Cannot invite existing group member"
        except HTTPException as e:
            assert e.status_code == 400
            print(f"[PASS] Blocked inviting existing member: {e.detail}")

        # 14. Cannot accept an already accepted invitation
        try:
            invitation_service.accept_invitation(db, invitation_id=bob_inv["id"], current_user_id=bob.id)
            assert False, "Cannot re-accept"
        except HTTPException as e:
            assert e.status_code == 400
            print(f"[PASS] Blocked re-accepting already accepted invitation: {e.detail}")

        # 15. Decline flow with Charlie
        charlie_inv = invitation_service.send_group_invitation(
            db, group_id=group.id, invitee_email=charlie.email, current_user_id=alice.id
        )
        print(f"[PASS] Alice invited Charlie (Invitation #{charlie_inv['id']})")

        decline_res = invitation_service.decline_invitation(db, invitation_id=charlie_inv["id"], current_user_id=charlie.id)
        assert "declined" in decline_res["message"].lower()
        print(f"[PASS] Charlie declined invitation: {decline_res['message']}")

        # Verify Charlie is NOT added to group
        assert group_repository.is_group_member(db, group.id, charlie.id) is False
        print(f"[PASS] Confirmed Charlie is NOT in group after decline")

        # 16. Cancellation by group member
        dave = auth_service.register_user(
            db, name="Dave", email=f"dave_{ts}@gmail.com", password="Password123!"
        )
        dave_inv = invitation_service.send_group_invitation(
            db, group_id=group.id, invitee_email=dave.email, current_user_id=alice.id
        )
        cancel_res = invitation_service.cancel_invitation(
            db, group_id=group.id, invitation_id=dave_inv["id"], current_user_id=alice.id
        )
        assert "cancelled" in cancel_res["message"].lower()
        print(f"[PASS] Group member cancelled pending invitation: {cancel_res['message']}")

        print("\n=======================================================")
        print("ALL 16 SERVICE, INTEGRATION, & SECURITY TESTS PASSED!!")
        print("=======================================================")

    finally:
        db.close()

if __name__ == "__main__":
    run_suite()
