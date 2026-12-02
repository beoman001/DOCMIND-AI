from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import require_teacher
from app.models.batch import Batch
from app.models.student import Student
from app.services.etlab_service import csv_etlab_exporter, excel_etlab_exporter
from app.services.pdf_service import pdf_service
from app.services.audit_service import audit_service

router = APIRouter(prefix="/exports", tags=["Exports & ETLAB Integration"])

def _verify_teacher_batch(db: Session, batch_id: str, teacher_id: str) -> Batch:
    batch = db.query(Batch).filter(Batch.id == batch_id, Batch.teacher_id == teacher_id).first()
    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found or access forbidden")
    return batch

@router.get("/csv")
def export_etlab_csv(
    batch_id: str = Query(...),
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    _verify_teacher_batch(db, batch_id, user["sub"])
    csv_content = csv_etlab_exporter.export(db, batch_id)
    audit_service.log_event(
        db, actor=user["name"], actor_role="teacher",
        student_id=None, batch_id=batch_id, action="ETLAB_EXPORT_CREATED",
        reason="Downloaded ETLAB CSV export"
    )
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=ETLAB_Export_{batch_id[:8]}.csv"}
    )

@router.get("/xlsx")
def export_etlab_xlsx(
    batch_id: str = Query(...),
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    _verify_teacher_batch(db, batch_id, user["sub"])
    xlsx_bytes = excel_etlab_exporter.export(db, batch_id)
    audit_service.log_event(
        db, actor=user["name"], actor_role="teacher",
        student_id=None, batch_id=batch_id, action="ETLAB_EXPORT_CREATED",
        reason="Downloaded ETLAB Excel export"
    )
    return Response(
        content=xlsx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=ETLAB_Export_{batch_id[:8]}.xlsx"}
    )

@router.get("/pdf/{student_id}")
def generate_student_pdf(
    student_id: str,
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(Student.id == student_id, Student.deleted_at == None).first()
    if not student or student.batch.teacher_id != user["sub"]:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found or access forbidden")
    pdf_bytes = pdf_service.generate_student_pdf(db, student_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"inline; filename=Student_Profile_{student_id[:8]}.pdf"}
    )
