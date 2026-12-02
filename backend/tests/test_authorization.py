from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_unauthenticated_access_denied():
    res = client.get("/api/teacher/dashboard")
    assert res.status_code in [401, 403]

def test_student_cannot_access_teacher_endpoints():
    # Login as seeded student Anita Sharma (+919876543212)
    req_res = client.post("/api/auth/request-otp", json={"phone_number": "+919876543212"})
    assert req_res.status_code == 200
    dev_otp = req_res.json()["dev_otp"]
    assert dev_otp is not None
    token_res = client.post("/api/auth/verify-otp", json={"phone_number": "+919876543212", "otp": dev_otp})
    assert token_res.status_code == 200
    token = token_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/teacher/dashboard", headers=headers)
    assert res.status_code == 403
