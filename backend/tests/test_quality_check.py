from app.services.quality_service import quality_check_service

def test_file_size_exceeded():
    large_bytes = b"0" * (6 * 1024 * 1024) # 6MB
    res = quality_check_service.validate_document(large_bytes, "test.pdf", "application/pdf")
    assert res["passed"] == False
    assert "exceeds maximum permitted limit" in res["message"]

def test_unsupported_file_extension():
    bytes_data = b"sample content"
    res = quality_check_service.validate_document(bytes_data, "test.exe", "application/octet-stream")
    assert res["passed"] == False
    assert "Unsupported file type" in res["message"]

def test_valid_file_passes():
    bytes_data = b"%PDF-1.4 sample pdf content"
    res = quality_check_service.validate_document(bytes_data, "document.pdf", "application/pdf")
    assert res["passed"] == True
