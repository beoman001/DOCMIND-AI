from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_pdf_generation():
    login_res = client.post("/api/auth/teacher/login", json={"email": "teacher@docmind.edu", "password": "admin123"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    students_res = client.get("/api/teacher/students", headers=headers)
    students = students_res.json()
    student_id = students[0]["id"]

    pdf_res = client.get(f"/api/exports/pdf/{student_id}", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF")
