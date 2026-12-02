from pydantic import BaseModel, ConfigDict
from typing import Optional
from app.schemas.common import UTCDatetime

class AuditLogResponse(BaseModel):
    id: str
    actor: str
    actor_role: str
    student_id: Optional[str] = None
    batch_id: Optional[str] = None
    action: str
    field: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    source_document_id: Optional[str] = None
    reason: Optional[str] = None
    timestamp: UTCDatetime

    model_config = ConfigDict(from_attributes=True)
