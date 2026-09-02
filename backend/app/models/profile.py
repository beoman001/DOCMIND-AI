import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Float, Boolean, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class ExtractedField(Base):
    __tablename__ = "extracted_fields"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String(36), ForeignKey("students.id"), nullable=False, index=True)
    field_name = Column(String(100), nullable=False, index=True)
    display_name = Column(String(255), nullable=False)
    category = Column(String(100), default="General") # Personal, Parent, Academic, KEAM, Address, Contact, Supplementary
    data_type = Column(String(50), default="string") # string, date, number, phone, email, boolean
    
    value = Column(Text, nullable=True) # AI extracted or human entered value
    confidence_score = Column(Float, default=1.0) # 0.0 to 1.0
    source_document_id = Column(String(36), ForeignKey("documents.id"), nullable=True)
    source_document_type = Column(String(100), nullable=True)
    
    extraction_method = Column(String(100), default="rule_based_ocr")
    extraction_version = Column(String(50), default="v1.0")
    
    is_verified = Column(Boolean, default=False)
    verified_by = Column(String(255), nullable=True) # Teacher ID or System
    verified_at = Column(DateTime, nullable=True)
    
    edited_by_student = Column(Boolean, default=False)
    edited_by_teacher = Column(Boolean, default=False)
    
    has_validation_conflict = Column(Boolean, default=False)
    validation_error_message = Column(Text, nullable=True)
    
    editable_by_student = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    student = relationship("Student", back_populates="profile_fields")
