from pydantic import BaseModel, ConfigDict
from typing import Dict, List, Optional
from app.schemas.common import UTCDatetime

class FieldSchema(BaseModel):
    id: str
    field_name: str
    display_name: str
    category: str
    data_type: str
    value: Optional[str] = None
    confidence_score: float
    source_document_type: Optional[str] = None
    is_verified: bool
    edited_by_student: bool
    edited_by_teacher: bool
    has_validation_conflict: bool
    validation_error_message: Optional[str] = None
    editable_by_student: bool

    model_config = ConfigDict(from_attributes=True)

class FieldUpdateByStudent(BaseModel):
    field_id: Optional[str] = None
    field_name: str
    proposed_value: str
    reason: Optional[str] = None

class SupplementaryIntakePayload(BaseModel):
    fields: Dict[str, str]

class ChecklistItem(BaseModel):
    document_type: str
    display_name: str
    required: bool
    applicable_condition: Optional[str] = None
    status: str # NOT_UPLOADED, PROCESSING, NEEDS_REUPLOAD, EXTRACTED, VERIFIED
    document_id: Optional[str] = None
    quality_message: Optional[str] = None
    updated_at: Optional[UTCDatetime] = None

class IntakeFormStep(BaseModel):
    step_number: int
    step_title: str
    fields: dict

class StudentProfileOverview(BaseModel):
    id: str
    name: str
    phone_number: str
    status: str
    batch_name: str
    profile_completion_percentage: int
    documents_uploaded_count: int
    total_required_documents_count: int
    fields_filled_count: int
    total_fields_count: int
    fields_verified_count: int
    revision_reason: Optional[str] = None
    checklist: List[ChecklistItem]
