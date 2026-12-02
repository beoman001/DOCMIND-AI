import io
from reportlab.pdfgen import canvas
from app.services.extraction_service import extraction_service


def _build_pdf_bytes(lines: list[str]) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    y = 750
    for line in lines:
        c.drawString(50, y, line)
        y -= 20
    c.save()
    return buf.getvalue()


def test_keam_schema_extraction():
    pdf_bytes = _build_pdf_bytes([
        "Candidate Name: MEERA KRISHNAN",
        "Application No: 2205910",
        "KEAM Rank: 1450",
        "Course: B.Tech Computer Science",
        "Category: General",
        "Date of Birth: 12/04/2005",
    ])
    res = extraction_service.extract_from_bytes(pdf_bytes, ".pdf", "KEAM_MEMO")
    assert res["success"] == True
    fields = {f["field_name"]: f for f in res["fields"]}
    assert fields["student_name"]["value"] == "MEERA KRISHNAN"
    assert fields["keam_rank"]["value"] == "1450"
    assert fields["keam_rank"]["confidence_score"] >= 0.90


def test_aadhaar_masking():
    pdf_bytes = _build_pdf_bytes([
        "Name: ANITA SHARMA",
        "DOB: 15/11/2004",
        "Gender: Female",
        "Aadhaar: 9876 5432 1098",
        "Address: Lotus Villa, Kochi",
        "682001",
    ])
    res = extraction_service.extract_from_bytes(pdf_bytes, ".pdf", "AADHAAR")
    assert res["success"] == True
    fields = {f["field_name"]: f for f in res["fields"]}
    assert fields["aadhaar_number"]["value"] == "XXXX XXXX 1098"
    assert fields["gender"]["value"] == "Female"


def test_anti_hallucination_on_empty_or_unmatched_document():
    res = extraction_service.extract("nonexistent_file.png", "KEAM_MEMO")
    assert res["success"] == True
    fields = {f["field_name"]: f for f in res["fields"]}
    assert fields["student_name"]["value"] == "NOT_FOUND"
    assert fields["keam_rank"]["value"] == "NOT_FOUND"
    assert fields["keam_rank"]["confidence_score"] == 0.0


def test_anti_hallucination_when_ocr_text_present():
    res = extraction_service._extract_aadhaar(
        "Name: ANITA SHARMA\nGender: Female\n1234 5678 9012\n682001"
    )
    fields = {f["field_name"]: f for f in res["fields"]}
    assert fields["student_name"]["value"] == "ANITA SHARMA"
    assert fields["gender"]["value"] == "Female"
    assert fields["aadhaar_number"]["value"] == "XXXX XXXX 9012"
    assert fields["pincode"]["value"] == "682001"
    assert fields["address"]["value"] == "NOT_FOUND"
    assert fields["address"]["confidence_score"] == 0.0
