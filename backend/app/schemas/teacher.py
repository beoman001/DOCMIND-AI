from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class BatchCreate(BaseModel):
    name: str = Field(..., example="B.Tech CSE 2026")
    academic_year: str = Field(..., example="2026")

class BatchResponse(BaseModel):
    id: str
    name: str
    academic_year: str
    student_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True

class StudentAdd(BaseModel):
    batch_id: str
    name: str = Field(..., example="Beon Binesh")
    phone_number: str = Field(..., example="+919876543210")

class StudentItemResponse(BaseModel):
    id: str
    batch_id: str
    batch_name: str
    name: str
    phone_number: str
    status: str
    completed_fields_count: int
    total_fields_count: int
    completion_percentage: int
    created_at: datetime

    class Config:
        from_attributes = True

class TeacherDashboardStats(BaseModel):
    total_students: int
    completed: int
    needs_review: int
    revisions_requested: int
    approved: int
    export_ready: int

class ProfileFieldUpdate(BaseModel):
    field_name: str
    value: str
    is_verified: bool = True

class RevisionRequest(BaseModel):
    reason: str = Field(..., example="Please upload a clearer copy of your Aadhaar.")
    affected_document_type: Optional[str] = None
    affected_field_name: Optional[str] = None
