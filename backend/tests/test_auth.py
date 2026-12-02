from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_teacher_login_success():
    res = client.post("/api/auth/teacher/login", json={"email": "teacher@docmind.edu", "password": "admin123"})
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "teacher"

def test_teacher_login_failure():
    res = client.post("/api/auth/teacher/login", json={"email": "teacher@docmind.edu", "password": "wrongpassword"})
    assert res.status_code == 401

def test_teacher_register_success():
    res = client.post("/api/auth/teacher/register", json={
        "name": "Prof. Alan Turing",
        "email": "turing@docmind.edu",
        "phone": "+919876543999",
        "password": "securepassword123"
    })
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "teacher"
    assert data["name"] == "Prof. Alan Turing"

def test_student_otp_flow():
    phone = "+919876543211"
    req_res = client.post("/api/auth/request-otp", json={"phone_number": phone})
    assert req_res.status_code in [200, 429]

def test_invalid_otp():
    verify_res = client.post("/api/auth/verify-otp", json={"phone_number": "+919876543212", "otp": "000000"})
    assert verify_res.status_code in [400, 404, 429]

def test_production_mode_requires_sms_provider():
    from app.core.config import settings
    prev_dev = settings.DEVELOPMENT_MODE
    prev_sms = settings.SMS_PROVIDER
    try:
        settings.DEVELOPMENT_MODE = False
        settings.SMS_PROVIDER = ""
        res = client.post("/api/auth/request-otp", json={"phone_number": "+919876543277"})
        assert res.status_code == 503
    finally:
        settings.DEVELOPMENT_MODE = prev_dev
        settings.SMS_PROVIDER = prev_sms
