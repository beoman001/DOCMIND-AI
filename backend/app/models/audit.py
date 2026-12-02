import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    actor = Column(String(255), nullable=False) # User ID or System
    actor_role = Column(String(50), nullable=False) # student, teacher, system
    student_id = Column(String(36), ForeignKey("students.id"), nullable=True, index=True)
    batch_id = Column(String(36), ForeignKey("batches.id"), nullable=True, index=True)
    
    action = Column(String(100), nullable=False)
    # Examples: STUDENT_EDITED_FIELD, TEACHER_EDITED_FIELD, DOCUMENT_UPLOADED,
    # DOCUMENT_REPLACED, EXTRACTION_COMPLETED, FIELD_VERIFIED, REVISION_REQUESTED,
    # STUDENT_APPROVED, ETLAB_EXPORT_CREATED
    
    field = Column(String(100), nullable=True)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    source_document_id = Column(String(36), nullable=True)
    document_version = Column(String(50), nullable=True)
    reason = Column(Text, nullable=True)
    
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    student = relationship("Student", back_populates="audit_logs")
