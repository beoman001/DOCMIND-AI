from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_export_requires_teacher_auth():
    res = client.get("/api/exports/csv?batch_id=batch123")
    assert res.status_code in [401, 403]

def test_export_approved_students_csv():
    # Login teacher
    login_res = client.post("/api/auth/teacher/login", json={"email": "teacher@docmind.edu", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Get batches
    batches_res = client.get("/api/teacher/batches", headers=headers)
    batch_id = batches_res.json()[0]["id"]

    # Export CSV
    export_res = client.get(f"/api/exports/csv?batch_id={batch_id}", headers=headers)
    assert export_res.status_code == 200
    assert "student_name" in export_res.text
    assert "VERIFIED_AND_APPROVED" in export_res.text

def test_export_approved_students_xlsx():
    login_res = client.post("/api/auth/teacher/login", json={"email": "teacher@docmind.edu", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    batches_res = client.get("/api/teacher/batches", headers=headers)
    batch_id = batches_res.json()[0]["id"]

    export_res = client.get(f"/api/exports/xlsx?batch_id={batch_id}", headers=headers)
    assert export_res.status_code == 200
    assert export_res.headers["content-type"] == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
