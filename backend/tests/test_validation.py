from app.services.extraction_service import extraction_service

def test_keam_schema_extraction():
    res = extraction_service.extract("dummy_path.png", "KEAM_MEMO")
    assert res["success"] == True
    fields = {f["field_name"]: f for f in res["fields"]}
    assert "keam_rank" in fields
    assert fields["keam_rank"]["confidence_score"] >= 0.90

def test_aadhaar_masking():
    res = extraction_service.extract("dummy_path.png", "AADHAAR")
    assert res["success"] == True
    fields = {f["field_name"]: f for f in res["fields"]}
    assert fields["aadhaar_number"]["value"].startswith("XXXX XXXX ")
