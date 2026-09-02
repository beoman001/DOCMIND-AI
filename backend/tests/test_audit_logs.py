from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_audit_log_endpoint():
    login_res = client.post("/api/auth/teacher/login", json={"email": "teacher@docmind.edu", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    audit_res = client.get("/api/audit/logs", headers=headers)
    assert audit_res.status_code == 200
    logs = audit_res.json()
    assert isinstance(logs, list)
    assert len(logs) > 0
    assert "actor" in logs[0]
    assert "action" in logs[0]
