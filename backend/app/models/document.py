import enum
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Enum as SQLEnum, Integer, Boolean, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class DocumentType(str, enum.Enum):
    KEAM_MEMO = "KEAM_MEMO"
    TWELFTH_MARKLIST = "TWELFTH_MARKLIST"
    AADHAAR = "AADHAAR"
    COMMUNITY_CERTIFICATE = "COMMUNITY_CERTIFICATE"
    INCOME_CERTIFICATE = "INCOME_CERTIFICATE"
    DISABILITY_CERTIFICATE = "DISABILITY_CERTIFICATE"
    PASSPORT_PHOTO = "PASSPORT_PHOTO"
    SUPPLEMENTARY_INTAKE = "SUPPLEMENTARY_INTAKE"

class DocumentStatus(str, enum.Enum):
    UPLOADED = "UPLOADED"
    PROCESSING = "PROCESSING"
    NEEDS_REUPLOAD = "NEEDS_REUPLOAD"
    VALID = "VALID"
    EXTRACTED = "EXTRACTED"
    VERIFIED = "VERIFIED"

class DocumentRequirement(Base):
    __tablename__ = "document_requirements"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    document_type = Column(SQLEnum(DocumentType), unique=True, nullable=False)
    required = Column(Boolean, default=True, nullable=False)
    applicable_condition = Column(String(255), nullable=True) # e.g. "if_applicable"
    display_order = Column(Integer, default=1, nullable=False)

class Document(Base):
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String(36), ForeignKey("students.id"), nullable=False, index=True)
    document_type = Column(SQLEnum(DocumentType), nullable=False)
    storage_path = Column(String(512), nullable=False)
    original_filename = Column(String(255), nullable=False)
    mime_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)
    
    status = Column(SQLEnum(DocumentStatus), default=DocumentStatus.UPLOADED, nullable=False)
    quality_status = Column(String(50), default="PASSED") # PASSED or FAILED
    quality_message = Column(Text, nullable=True)
    
    version = Column(Integer, default=1, nullable=False)
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    processed_at = Column(DateTime, nullable=True)
    deleted_at = Column(DateTime, nullable=True)

    student = relationship("Student", back_populates="documents")
