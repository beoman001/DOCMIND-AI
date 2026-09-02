from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import require_teacher
from app.models.audit import AuditLog
from app.schemas.audit import AuditLogResponse

router = APIRouter(prefix="/audit", tags=["Audit Log"])

@router.get("/logs", response_model=List[AuditLogResponse])
def get_audit_logs(
    student_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)
    if student_id:
        query = query.filter(AuditLog.student_id == student_id)
    if action:
        query = query.filter(AuditLog.action == action)

    logs = query.order_by(AuditLog.timestamp.desc()).limit(100).all()
    return logs
