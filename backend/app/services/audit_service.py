from typing import Optional
from sqlalchemy.orm import Session
from app.models.audit import AuditLog

class AuditService:
    @staticmethod
    def log_event(
        db: Session,
        actor: str,
        actor_role: str,
        student_id: Optional[str],
        action: str,
        field: Optional[str] = None,
        old_value: Optional[str] = None,
        new_value: Optional[str] = None,
        source_document_id: Optional[str] = None,
        reason: Optional[str] = None,
        batch_id: Optional[str] = None,
    ):
        log_entry = AuditLog(
            actor=actor,
            actor_role=actor_role,
            student_id=student_id,
            batch_id=batch_id,
            action=action,
            field=field,
            old_value=old_value,
            new_value=new_value,
            source_document_id=source_document_id,
            reason=reason
        )
        db.add(log_entry)
        db.commit()
        return log_entry

audit_service = AuditService()
