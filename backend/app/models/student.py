import enum
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from app.core.database import Base

class StudentStatus(str, enum.Enum):
    INVITED = "INVITED"
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    UNDER_REVIEW = "UNDER_REVIEW"
    REVISIONS_REQUESTED = "REVISIONS_REQUESTED"
    APPROVED = "APPROVED"
    ETLAB_EXPORTED = "ETLAB_EXPORTED"

class Student(Base):
    __tablename__ = "students"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    batch_id = Column(String(36), ForeignKey("batches.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    phone_number = Column(String(50), nullable=False, index=True)
    status = Column(SQLEnum(StudentStatus), default=StudentStatus.INVITED, nullable=False)
    
    deleted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    batch = relationship("Batch", back_populates="students")
    documents = relationship("Document", back_populates="student", cascade="all, delete-orphan")
    profile_fields = relationship("ExtractedField", back_populates="student", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="student", cascade="all, delete-orphan")
