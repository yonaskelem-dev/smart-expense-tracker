import sys
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_tests():
    print("=== STARTING FULL INVITATION SYSTEM INTEGRATION TEST ===")
    
    # Generate unique test emails using timestamp
    import time
    ts = int(time.time())
    alice_email = f"alice_{ts}@gmail.com"
    bob_email = f"bob_{ts}@gmail.com"
    charlie_email = f"charlie_{ts}@gmail.com"
    
    # 1. Register Alice
    res = client.post("/api/v1/auth/register", json={
        "name": "Alice Tester",
        "email": alice_email,
        "password": "Password123!"
    })
    assert res.status_code == 200, f"Register Alice failed: {res.text}"
    alice_token = res.json()["access_token"]
    alice_headers = {"Authorization": f"Bearer {alice_token}"}
    print("[PASS] Registered Alice")

    # 2. Register Bob
    res = client.post("/api/v1/auth/register", json={
        "name": "Bob Tester",
        "email": bob_email,
        "password": "Password123!"
    })
    assert res.status_code == 200, f"Register Bob failed: {res.text}"
    bob_token = res.json()["access_token"]
    bob_headers = {"Authorization": f"Bearer {bob_token}"}
    print("[PASS] Registered Bob")

    # 3. Register Charlie
    res = client.post("/api/v1/auth/register", json={
        "name": "Charlie Tester",
        "email": charlie_email,
        "password": "Password123!"
    })
    assert res.status_code == 200, f"Register Charlie failed: {res.text}"
    charlie_token = res.json()["access_token"]
    charlie_headers = {"Authorization": f"Bearer {charlie_token}"}
    print("[PASS] Registered Charlie")

    # 4. Email validation on registration: Reject user@123.com and user@abc.xyzrandom
    res_bad1 = client.post("/api/v1/auth/register", json={
        "name": "Bad Domain",
        "email": "user@123.com",
        "password": "Password123!"
    })
    assert res_bad1.status_code == 422, f"Expected 422 for numeric domain, got {res_bad1.status_code}: {res_bad1.text}"
    print("[PASS] Registration correctly rejected 'user@123.com' (numeric domain)")

    res_bad2 = client.post("/api/v1/auth/register", json={
        "name": "Bad TLD",
        "email": "user@abc.xyzrandom",
        "password": "Password123!"
    })
    assert res_bad2.status_code == 422, f"Expected 422 for bad TLD, got {res_bad2.status_code}: {res_bad2.text}"
    print("[PASS] Registration correctly rejected 'user@abc.xyzrandom' (unrecognized TLD)")

    # 5. Alice creates a group
    res = client.post("/api/v1/groups/", json={
        "name": "Weekend Road Trip",
        "description": "Cabin & gas expenses"
    }, headers=alice_headers)
    assert res.status_code == 200, f"Create group failed: {res.text}"
    group_id = res.json()["id"]
    print(f"[PASS] Alice created group #{group_id} ('Weekend Road Trip')")

    # 6. Alice tries to invite with invalid email format (numeric domain)
    res = client.post(f"/api/v1/groups/{group_id}/invitations", json={
        "email": "friend@123.com"
    }, headers=alice_headers)
    assert res.status_code == 422, f"Expected 422 for friend@123.com, got: {res.status_code}"
    print("[PASS] Invitation endpoint rejected 'friend@123.com'")

    # 7. Alice tries to invite unregistered user
    res = client.post(f"/api/v1/groups/{group_id}/invitations", json={
        "email": f"unregistered_{ts}@gmail.com"
    }, headers=alice_headers)
    assert res.status_code == 404, f"Expected 404 for unregistered email, got {res.status_code}: {res.text}"
    assert "The user must register first" in res.json()["detail"]
    print("[PASS] Invitation endpoint returned 404 for unregistered user")

    # 8. Alice tries to invite herself
    res = client.post(f"/api/v1/groups/{group_id}/invitations", json={
        "email": alice_email
    }, headers=alice_headers)
    assert res.status_code == 400, f"Expected 400 when inviting oneself, got {res.status_code}: {res.text}"
    assert "cannot invite yourself" in res.json()["detail"].lower()
    print("[PASS] Invitation endpoint blocked self-invitation")

    # 9. Alice invites Bob
    res = client.post(f"/api/v1/groups/{group_id}/invitations", json={
        "email": bob_email
    }, headers=alice_headers)
    assert res.status_code == 200, f"Invite Bob failed: {res.text}"
    invitation_bob = res.json()
    assert invitation_bob["group_id"] == group_id
    assert invitation_bob["status"] == "pending"
    assert invitation_bob["invited_user_email"] == bob_email
    bob_invitation_id = invitation_bob["id"]
    print(f"[PASS] Alice invited Bob successfully (Invitation #{bob_invitation_id})")

    # 10. Duplicate invitation to Bob is prevented
    res = client.post(f"/api/v1/groups/{group_id}/invitations", json={
        "email": bob_email
    }, headers=alice_headers)
    assert res.status_code == 400, f"Expected 400 for duplicate invitation, got {res.status_code}: {res.text}"
    assert "already been sent" in res.json()["detail"]
    print("[PASS] Duplicate pending invitation to Bob was blocked")

    # 11. Bob gets his pending invitations
    res = client.get("/api/v1/invitations/", headers=bob_headers)
    assert res.status_code == 200, f"Get Bob invitations failed: {res.text}"
    bob_invs = res.json()
    assert len(bob_invs) == 1
    assert bob_invs[0]["id"] == bob_invitation_id
    assert bob_invs[0]["group_name"] == "Weekend Road Trip"
    assert bob_invs[0]["inviter_name"] == "Alice Tester"
    print(f"[PASS] Bob saw pending invitation with group and inviter details")

    # 12. Unauthorized user cannot accept Bob's invitation
    res = client.post(f"/api/v1/invitations/{bob_invitation_id}/accept", headers=charlie_headers)
    assert res.status_code == 403, f"Expected 403 when Charlie tries to accept Bob's invite, got {res.status_code}"
    print("[PASS] Security check: Charlie cannot accept Bob's invitation")

    # 13. Bob accepts the invitation
    res = client.post(f"/api/v1/invitations/{bob_invitation_id}/accept", headers=bob_headers)
    assert res.status_code == 200, f"Bob accept failed: {res.text}"
    assert res.json()["group_id"] == group_id
    print("[PASS] Bob accepted the invitation")

    # 14. Bob cannot accept again
    res = client.post(f"/api/v1/invitations/{bob_invitation_id}/accept", headers=bob_headers)
    assert res.status_code == 400, f"Expected 400 for already accepted, got {res.status_code}"
    print("[PASS] Cannot accept an already accepted invitation")

    # 15. Verify Bob is now an active group member
    res = client.get(f"/api/v1/balances/groups/{group_id}", headers=bob_headers)
    assert res.status_code == 200, f"Get group balances failed: {res.text}"
    member_names = [m["name"] for m in res.json()["balances"]]
    assert "Bob Tester" in member_names
    assert "Alice Tester" in member_names
    print(f"[PASS] Bob is now an active group member! Members: {member_names}")

    # 16. Alice cannot invite Bob again because he is already a member
    res = client.post(f"/api/v1/groups/{group_id}/invitations", json={
        "email": bob_email
    }, headers=alice_headers)
    assert res.status_code == 400, f"Expected 400 for existing member, got {res.status_code}"
    assert "already a member" in res.json()["detail"]
    print("[PASS] Inviting existing group member was blocked")

    # 17. Test Decline flow with Charlie
    res = client.post(f"/api/v1/groups/{group_id}/invitations", json={
        "email": charlie_email
    }, headers=alice_headers)
    assert res.status_code == 200, f"Invite Charlie failed: {res.text}"
    charlie_invitation_id = res.json()["id"]
    print(f"[PASS] Alice invited Charlie (Invitation #{charlie_invitation_id})")

    # Charlie declines
    res = client.post(f"/api/v1/invitations/{charlie_invitation_id}/decline", headers=charlie_headers)
    assert res.status_code == 200, f"Charlie decline failed: {res.text}"
    print("[PASS] Charlie declined invitation")

    # Verify Charlie is NOT added to the group
    res = client.get(f"/api/v1/balances/groups/{group_id}", headers=alice_headers)
    assert res.status_code == 200
    member_names = [m["name"] for m in res.json()["balances"]]
    assert "Charlie Tester" not in member_names
    print("[PASS] Charlie was NOT added to the group after declining")

    print("\n=======================================================")
    print("ALL 17 INTEGRATION & SECURITY TESTS PASSED PERFECTLY!")
    print("=======================================================")

if __name__ == "__main__":
    run_tests()
