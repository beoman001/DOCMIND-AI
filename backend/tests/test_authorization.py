from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_unauthenticated_access_denied():
    res = client.get("/api/teacher/dashboard")
    assert res.status_code in [401, 403]

def test_student_cannot_access_teacher_endpoints():
    # Login as student using standard seeded number
    req_res = client.post("/api/auth/request-otp", json={"phone_number": "+919876543299"})
    if req_res.status_code == 200 and "dev_otp" in req_res.json():
        dev_otp = req_res.json()["dev_otp"]
        token_res = client.post("/api/auth/verify-otp", json={"phone_number": "+919876543299", "otp": dev_otp})
        if token_res.status_code == 200:
            token = token_res.json()["access_token"]
            headers = {"Authorization": f"Bearer {token}"}
            res = client.get("/api/teacher/dashboard", headers=headers)
            assert res.status_code == 403
