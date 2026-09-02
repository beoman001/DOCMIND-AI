from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class DocumentResponse(BaseModel):
    id: str
    student_id: str
    document_type: str
    original_filename: str
    mime_type: str
    file_size: int
    status: str
    quality_status: str
    quality_message: Optional[str] = None
    version: int
    signed_url: Optional[str] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True

class QualityCheckResponse(BaseModel):
    passed: bool
    message: str
