import json
import urllib.request
import urllib.error
import time
import uuid

BASE_URL = "http://127.0.0.1:8000/api/v1"

def request(method, path, body=None, token=None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as resp:
            status = resp.status
            content = resp.read().decode("utf-8")
            return status, json.loads(content) if content else None
    except urllib.error.HTTPError as e:
        content = e.read().decode("utf-8")
        try:
            err_json = json.loads(content)
        except Exception:
            err_json = content
        return e.code, err_json

def run_tests():
    print("=== STARTING FULL END-TO-END INTEGRATION TEST ===")
    
    # 0. Health check
    req = urllib.request.Request("http://127.0.0.1:8000/")
    with urllib.request.urlopen(req) as resp:
        print(f"[0] Root Healthcheck: {resp.status} - {resp.read().decode('utf-8')}")
    
    unique_suffix = str(uuid.uuid4())[:6]
    user1_email = f"alice_{unique_suffix}@example.com"
    user2_email = f"bob_{unique_suffix}@example.com"
    
    # 1. Register User 1
    status, u1 = request("POST", "/auth/register", {
        "name": "Alice Tester",
        "email": user1_email,
        "password": "Password123!"
    })
    assert status == 201, f"User 1 register failed: {status} {u1}"
    user1_id = u1["id"]
    print(f"[1] Registered User 1: ID={user1_id}, Email={user1_email}")
    
    # 2. Login User 1
    status, auth1 = request("POST", "/auth/login", {
        "email": user1_email,
        "password": "Password123!"
    })
    assert status == 200, f"User 1 login failed: {status} {auth1}"
    token1 = auth1["access_token"]
    print(f"[2] Logged in User 1: Token received ({token1[:15]}...)")
    
    # 3. User 1 Profile
    status, prof1 = request("GET", "/users/me", token=token1)
    assert status == 200 and prof1["id"] == user1_id
    print(f"[3] Fetched User 1 Profile: {prof1['name']}")
    
    # 4. Register & Login User 2
    status, u2 = request("POST", "/auth/register", {
        "name": "Bob Tester",
        "email": user2_email,
        "password": "Password123!"
    })
    assert status == 201
    user2_id = u2["id"]
    status, auth2 = request("POST", "/auth/login", {
        "email": user2_email,
        "password": "Password123!"
    })
    token2 = auth2["access_token"]
    print(f"[4] Registered & Logged in User 2: ID={user2_id}, Email={user2_email}")
    
    # 5. Create Group by User 1
    status, grp = request("POST", "/groups/", {
        "name": f"Test Group {unique_suffix}",
        "description": "Integration test trip expenses"
    }, token=token1)
    assert status == 201, f"Create group failed: {status} {grp}"
    group_id = grp["id"]
    print(f"[5] Created Group: ID={group_id}, Name={grp['name']}")
    
    # 6. Add User 2 to Group
    status, member = request("POST", f"/groups/{group_id}/members?user_id={user2_id}", token=token1)
    assert status == 201, f"Add member failed: {status} {member}"
    print(f"[6] Added User 2 to Group {group_id}")
    
    # 7. Create Expense: Equal Split ($100 total -> $50 each)
    status, exp1 = request("POST", "/expenses/", {
        "group_id": group_id,
        "description": "Hotel Room",
        "amount": 100.00,
        "category": "Housing & Rent",
        "expense_date": "2026-11-21T12:00:00Z",
        "split_type": "equal",
        "splits": [
            {"user_id": user1_id},
            {"user_id": user2_id}
        ]
    }, token=token1)
    assert status == 201, f"Expense 1 (Equal) failed: {status} {exp1}"
    print(f"[7] Created Equal Split Expense: ID={exp1['id']}, Amount=${exp1['amount']}")
    
    # 8. Create Expense: Exact Split ($60 total -> Alice: $40, Bob: $20)
    status, exp2 = request("POST", "/expenses/", {
        "group_id": group_id,
        "description": "Dinner at Restaurant",
        "amount": 60.00,
        "category": "Food & Drinks",
        "expense_date": "2026-11-21T18:00:00Z",
        "split_type": "exact",
        "splits": [
            {"user_id": user1_id, "amount": 40.00},
            {"user_id": user2_id, "amount": 20.00}
        ]
    }, token=token1)
    assert status == 201, f"Expense 2 (Exact) failed: {status} {exp2}"
    print(f"[8] Created Exact Split Expense: ID={exp2['id']}, Amount=${exp2['amount']}")
    
    # 9. Create Expense: Percentage Split ($200 total -> Alice: 70%, Bob: 30%)
    status, exp3 = request("POST", "/expenses/", {
        "group_id": group_id,
        "description": "Rental Car",
        "amount": 200.00,
        "category": "Transportation",
        "expense_date": "2026-11-21T19:00:00Z",
        "split_type": "percentage",
        "splits": [
            {"user_id": user1_id, "percentage": 70.00},
            {"user_id": user2_id, "percentage": 30.00}
        ]
    }, token=token1)
    assert status == 201, f"Expense 3 (Percentage) failed: {status} {exp3}"
    print(f"[9] Created Percentage Split Expense: ID={exp3['id']}, Amount=${exp3['amount']}")
    
    # 10. List Group Expenses
    status, exps = request("GET", f"/expenses/group/{group_id}", token=token1)
    assert status == 200 and len(exps) == 3
    print(f"[10] Listed Group Expenses: Count={len(exps)}")
    
    # 11. Check Group Balances
    # Calculation:
    # Exp 1 ($100 paid by Alice): Alice paid 100, owes 50 -> net +50. Bob owes 50 -> net -50.
    # Exp 2 ($60 paid by Alice): Alice paid 60, owes 40 -> net +20. Bob owes 20 -> net -20.
    # Exp 3 ($200 paid by Alice): Alice paid 200, owes 140 -> net +60. Bob owes 60 -> net -60.
    # Total Alice Net: +50 + +20 + +60 = +$130.00
    # Total Bob Net:   -50 + -20 + -60 = -$130.00
    status, balances_res = request("GET", f"/balances/group/{group_id}", token=token1)
    assert status == 200
    balances = {b["user_id"]: float(b["net_balance"]) for b in balances_res["balances"]}
    print(f"[11] Group Balances: {balances}")
    assert abs(balances[user1_id] - 130.00) < 0.01
    assert abs(balances[user2_id] - (-130.00)) < 0.01
    print("     ✓ Group Balances perfectly match expected mathematical totals (Alice: +$130, Bob: -$130)")
    
    # 12. Check Balance Summary for Alice
    status, summary1 = request("GET", "/balances/summary", token=token1)
    assert status == 200
    print(f"[12] Alice Balance Summary: Owed=${summary1['you_are_owed']}, Owe=${summary1['you_owe']}, Net=${summary1['net_balance']}")
    assert abs(float(summary1["you_are_owed"]) - 130.00) < 0.01
    
    # 13. Settlement Suggestions
    status, suggestions = request("GET", f"/settlements/suggestions/{group_id}", token=token1)
    assert status == 200 and len(suggestions) == 1
    sug = suggestions[0]
    print(f"[13] Settlement Suggestion: {sug['from_user_name']} pays {sug['to_user_name']} ${sug['amount']}")
    assert sug["from_user_id"] == user2_id and sug["to_user_id"] == user1_id
    assert abs(float(sug["amount"]) - 130.00) < 0.01
    
    # 14. Record Settlement (Bob pays Alice $130)
    status, settlement = request("POST", "/settlements/", {
        "group_id": group_id,
        "paid_to": user1_id,
        "amount": 130.00
    }, token=token2)
    assert status == 201, f"Record settlement failed: {status} {settlement}"
    print(f"[14] Recorded Settlement: ID={settlement['id']}, Amount=${settlement['amount']}")
    
    # 15. Verify Balances after Settlement
    status, post_balances = request("GET", f"/balances/group/{group_id}", token=token1)
    post_dict = {b["user_id"]: float(b["net_balance"]) for b in post_balances["balances"]}
    print(f"[15] Post-Settlement Balances: {post_dict}")
    assert abs(post_dict[user1_id]) < 0.01 and abs(post_dict[user2_id]) < 0.01
    print("     ✓ All balances are now $0.00 (Fully Settled!)")
    
    print("\n=== ALL 15 END-TO-END INTEGRATION TESTS PASSED PERFECTLY ===")

if __name__ == "__main__":
    run_tests()
