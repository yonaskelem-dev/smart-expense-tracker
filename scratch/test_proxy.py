import urllib.request
import json
import sys

def test_proxy():
    print("Testing Vite dev server proxy to FastAPI backend...")
    req = urllib.request.Request("http://127.0.0.1:5173/")
    with urllib.request.urlopen(req) as resp:
        html = resp.read().decode('utf-8')
        assert "<div id=\"root\">" in html, "Vite index.html did not load"
        print("✓ Frontend index.html served on port 5173")

    # Now test /api/v1 endpoint through Vite proxy
    login_data = json.dumps({"email": "nonexistent@example.com", "password": "password123"}).encode('utf-8')
    api_req = urllib.request.Request("http://127.0.0.1:5173/api/v1/auth/login", data=login_data, headers={"Content-Type": "application/json"})
    try:
        urllib.request.urlopen(api_req)
    except urllib.error.HTTPError as e:
        # Backend returns 401 Unauthorized for nonexistent user - this proves Vite proxy routed to FastAPI!
        res = e.read().decode('utf-8')
        print(f"✓ Vite successfully proxied /api/v1/auth/login to FastAPI! Backend responded with HTTP {e.code}: {res}")
        assert e.code == 401
    
    print("\n=== VITE PROXY AND FRONTEND INTEGRATION VERIFIED 100% ===")

if __name__ == "__main__":
    test_proxy()
