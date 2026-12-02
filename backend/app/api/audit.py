from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import require_teacher
from app.models.audit import AuditLog
from app.models.batch import Batch
from app.models.student import Student
from app.schemas.audit import AuditLogResponse

router = APIRouter(prefix="/audit", tags=["Audit Log"])

@router.get("/logs", response_model=List[AuditLogResponse])
def get_audit_logs(
    student_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    teacher_batch_ids = [b.id for b in db.query(Batch.id).filter(Batch.teacher_id == teacher_id).all()]
    if not teacher_batch_ids:
        return []

    teacher_student_ids = [
        s.id for s in db.query(Student.id).filter(Student.batch_id.in_(teacher_batch_ids)).all()
    ]

    if student_id:
        if student_id not in teacher_student_ids:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found or access forbidden")
        query = db.query(AuditLog).filter(AuditLog.student_id == student_id)
    else:
        conditions = [AuditLog.batch_id.in_(teacher_batch_ids)]
        if teacher_student_ids:
            conditions.append(AuditLog.student_id.in_(teacher_student_ids))
        query = db.query(AuditLog).filter(or_(*conditions))

    if action:
        query = query.filter(AuditLog.action == action)

    logs = query.order_by(AuditLog.timestamp.desc()).limit(100).all()
    return logs
