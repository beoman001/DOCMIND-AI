from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_valid_state_transitions():
    # George Joseph (+919876543215) starts in DRAFT state
    phone = "+919876543215"
    req_res = client.post("/api/auth/request-otp", json={"phone_number": phone})
    assert req_res.status_code == 200
    dev_otp = req_res.json()["dev_otp"]
    verify_res = client.post("/api/auth/verify-otp", json={"phone_number": phone, "otp": dev_otp})
    assert verify_res.status_code == 200
    token = verify_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    sub_res = client.post("/api/student/submit", headers=headers)
    assert sub_res.status_code == 200
    assert sub_res.json()["status"] == "UNDER_REVIEW"
