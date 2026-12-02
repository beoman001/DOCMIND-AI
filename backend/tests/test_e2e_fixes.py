import io
from fastapi.testclient import TestClient
from reportlab.pdfgen import canvas
from app.main import app

client = TestClient(app)


def _make_pdf(lines: list[str]) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    y = 750
    for line in lines:
        c.drawString(50, y, line)
        y -= 20
    c.save()
    return buf.getvalue()


def _login_teacher(email: str, password: str) -> dict:
    res = client.post("/api/auth/teacher/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _login_student(phone: str) -> dict:
    req = client.post("/api/auth/request-otp", json={"phone_number": phone})
    assert req.status_code == 200
    otp = req.json()["dev_otp"]
    ver = client.post("/api/auth/verify-otp", json={"phone_number": phone, "otp": otp})
    assert ver.status_code == 200
    return {"Authorization": f"Bearer {ver.json()['access_token']}"}


def test_cross_teacher_idor_isolation():
    # Register a second teacher
    reg = client.post("/api/auth/teacher/register", json={
        "name": "Prof. Ada Lovelace",
        "email": "ada@docmind.edu",
        "password": "password123"
    })
    assert reg.status_code == 200
    ada_headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    sarah_headers = _login_teacher("teacher@docmind.edu", "admin123")
    sarah_batches = client.get("/api/teacher/batches", headers=sarah_headers).json()
    sarah_batch_id = sarah_batches[0]["id"]
    sarah_students = client.get("/api/teacher/students", headers=sarah_headers).json()
    sarah_student_id = sarah_students[0]["id"]

    # Ada must not export Sarah's batch or download Sarah's student PDF or read Sarah's student audit logs
    assert client.get(f"/api/exports/csv?batch_id={sarah_batch_id}", headers=ada_headers).status_code == 404
    assert client.get(f"/api/exports/xlsx?batch_id={sarah_batch_id}", headers=ada_headers).status_code == 404
    assert client.get(f"/api/exports/pdf/{sarah_student_id}", headers=ada_headers).status_code == 404
    assert client.get(f"/api/audit/logs?student_id={sarah_student_id}", headers=ada_headers).status_code == 404
    assert client.get("/api/audit/logs", headers=ada_headers).json() == []


def test_intake_upload_cross_doc_and_locked_state():
    sarah_headers = _login_teacher("teacher@docmind.edu", "admin123")
    batches = client.get("/api/teacher/batches", headers=sarah_headers).json()
    batch_id = batches[0]["id"]

    # Add a fresh student in INVITED state
    add_res = client.post("/api/teacher/students", headers=sarah_headers, json={
        "batch_id": batch_id,
        "name": "Meera Krishnan",
        "phone_number": "+919876543288"
    })
    assert add_res.status_code == 200
    student_id = add_res.json()["id"]

    student_headers = _login_student("+919876543288")

    # 1. Invalid document_type returns 400
    bad_type = client.post(
        "/api/student/documents",
        headers=student_headers,
        data={"document_type": "NON_EXISTENT"},
        files={"file": ("doc.pdf", b"%PDF-1.4 content", "application/pdf")},
    )
    assert bad_type.status_code == 400

    # 2. Upload two real PDFs; multi-document provenance must be preserved
    keam_pdf = _make_pdf([
        "Candidate Name: MEERA KRISHNAN",
        "Application No: 1104829",
        "KEAM Rank: 4820",
        "Date of Birth: 15/11/2004",
    ])
    aadhaar_pdf = _make_pdf([
        "Name: MEERA KRISHNAN",
        "DOB: 15/11/2004",
        "Gender: Female",
        "Aadhaar: 9876 5432 1098",
        "682001",
    ])

    up1 = client.post(
        "/api/student/documents",
        headers=student_headers,
        data={"document_type": "KEAM_MEMO"},
        files={"file": ("keam.pdf", keam_pdf, "application/pdf")},
    )
    assert up1.status_code == 200
    assert up1.json()["quality_status"] == "PASSED"

    up2 = client.post(
        "/api/student/documents",
        headers=student_headers,
        data={"document_type": "AADHAAR"},
        files={"file": ("aadhaar.pdf", aadhaar_pdf, "application/pdf")},
    )
    assert up2.status_code == 200

    # 3. Supplementary intake upsert works without 404
    intake_res = client.post(
        "/api/student/intake",
        headers=student_headers,
        json={"fields": {
            "house_name": "Lotus Villa",
            "district": "Ernakulam",
            "father_name": "Krishnan Nair",
            "emergency_contact": "+919876543289",
        }},
    )
    assert intake_res.status_code == 200

    # 4. Introduce a cross-doc DOB mismatch via student edit on one provenance row, then submit
    profile_fields = client.get("/api/student/profile", headers=student_headers).json()
    dob_rows = [f for f in profile_fields if f["field_name"] == "date_of_birth"]
    assert len(dob_rows) == 2

    edit_res = client.patch(
        "/api/student/profile",
        headers=student_headers,
        json={"field_id": dob_rows[0]["id"], "field_name": "date_of_birth", "proposed_value": "01/01/2005"},
    )
    assert edit_res.status_code == 200

    # Verify cross-doc conflict was detected
    refreshed_fields = client.get("/api/student/profile", headers=student_headers).json()
    dob_conflicts = [f for f in refreshed_fields if f["field_name"] == "date_of_birth" and f["has_validation_conflict"]]
    assert len(dob_conflicts) == 2

    # Submit moves student to UNDER_REVIEW and locks further student edits
    sub_res = client.post("/api/student/submit", headers=student_headers)
    assert sub_res.status_code == 200
    assert sub_res.json()["status"] == "UNDER_REVIEW"

    locked_edit = client.patch(
        "/api/student/profile",
        headers=student_headers,
        json={"field_name": "district", "proposed_value": "Thrissur"},
    )
    assert locked_edit.status_code == 400

    # 5. Teacher cannot approve while conflict exists
    blocked_approve = client.post(f"/api/teacher/students/{student_id}/approve", headers=sarah_headers)
    assert blocked_approve.status_code == 400

    # Teacher resolves the conflicting DOB row -> validation re-runs and clears BOTH rows
    fix_res = client.patch(
        f"/api/teacher/profile-fields/{dob_rows[0]['id']}",
        headers=sarah_headers,
        json={"field_name": "date_of_birth", "value": "15/11/2004", "is_verified": True},
    )
    assert fix_res.status_code == 200

    approve_res = client.post(f"/api/teacher/students/{student_id}/approve", headers=sarah_headers)
    assert approve_res.status_code == 200

    # Review data includes mime_type for PDF preview
    review = client.get(f"/api/teacher/students/{student_id}/review", headers=sarah_headers).json()
    assert review["documents"][0]["mime_type"] == "application/pdf"
    # Signed URL serves document
    signed_url = review["documents"][0]["signed_url"]
    doc_file_res = client.get(signed_url)
    assert doc_file_res.status_code == 200
    assert doc_file_res.content.startswith(b"%PDF")
