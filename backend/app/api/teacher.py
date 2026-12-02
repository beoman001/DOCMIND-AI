from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import require_teacher
from app.models.batch import Batch
from app.models.student import Student, StudentStatus
from app.models.document import Document, DocumentStatus
from app.models.profile import ExtractedField
from app.models.audit import AuditLog
from app.schemas.teacher import BatchCreate, BatchResponse, StudentAdd, StudentItemResponse, TeacherDashboardStats, ProfileFieldUpdate, RevisionRequest
from app.services.audit_service import audit_service
from app.services.storage_service import storage_service
from app.services.validation_service import validation_service

router = APIRouter(prefix="/teacher", tags=["Teacher Portal"])

@router.get("/dashboard", response_model=TeacherDashboardStats)
def get_teacher_dashboard_stats(
    payload: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = payload["sub"]
    # Get teacher batches
    batch_ids = [b.id for b in db.query(Batch).filter(Batch.teacher_id == teacher_id).all()]
    
    if not batch_ids:
        return TeacherDashboardStats(
            total_students=0, completed=0, needs_review=0,
            revisions_requested=0, approved=0, export_ready=0
        )

    students = db.query(Student).filter(Student.batch_id.in_(batch_ids), Student.deleted_at == None).all()
    
    total = len(students)
    completed = sum(1 for s in students if s.status in [StudentStatus.APPROVED, StudentStatus.ETLAB_EXPORTED])
    needs_review = sum(1 for s in students if s.status in [StudentStatus.SUBMITTED, StudentStatus.UNDER_REVIEW])
    revisions = sum(1 for s in students if s.status == StudentStatus.REVISIONS_REQUESTED)
    approved = sum(1 for s in students if s.status == StudentStatus.APPROVED)
    export_ready = approved

    return TeacherDashboardStats(
        total_students=total,
        completed=completed,
        needs_review=needs_review,
        revisions_requested=revisions,
        approved=approved,
        export_ready=export_ready
    )

@router.post("/batches", response_model=BatchResponse)
def create_batch(
    payload_data: BatchCreate,
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    batch = Batch(
        teacher_id=teacher_id,
        name=payload_data.name,
        academic_year=payload_data.academic_year
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return BatchResponse(
        id=batch.id,
        name=batch.name,
        academic_year=batch.academic_year,
        student_count=0,
        created_at=batch.created_at
    )

@router.get("/batches", response_model=List[BatchResponse])
def list_batches(
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    batches = db.query(Batch).filter(Batch.teacher_id == teacher_id).all()
    result = []
    for b in batches:
        count = db.query(Student).filter(Student.batch_id == b.id, Student.deleted_at == None).count()
        result.append(BatchResponse(
            id=b.id,
            name=b.name,
            academic_year=b.academic_year,
            student_count=count,
            created_at=b.created_at
        ))
    return result

@router.post("/students", response_model=StudentItemResponse)
def add_student(
    student_data: StudentAdd,
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    # Check batch ownership
    batch = db.query(Batch).filter(Batch.id == student_data.batch_id, Batch.teacher_id == teacher_id).first()
    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found or access denied")

    clean_phone = student_data.phone_number.strip().replace(" ", "").replace("-", "")
    existing = db.query(Student).filter(Student.phone_number == clean_phone, Student.deleted_at == None).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Student with this phone number already exists")

    student = Student(
        batch_id=batch.id,
        name=student_data.name,
        phone_number=clean_phone,
        status=StudentStatus.INVITED
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    audit_service.log_event(
        db, actor=user["name"], actor_role="teacher",
        student_id=student.id, action="STUDENT_ADDED",
        reason=f"Added to batch {batch.name}"
    )

    return StudentItemResponse(
        id=student.id,
        batch_id=batch.id,
        batch_name=batch.name,
        name=student.name,
        phone_number=student.phone_number,
        status=student.status.value,
        completed_fields_count=0,
        total_fields_count=52,
        completion_percentage=0,
        created_at=student.created_at
    )

@router.get("/students", response_model=List[StudentItemResponse])
def get_students_roster(
    batch_id: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    batch_query = db.query(Batch.id).filter(Batch.teacher_id == teacher_id)
    if batch_id:
        batch_query = batch_query.filter(Batch.id == batch_id)
    allowed_batch_ids = [b.id for b in batch_query.all()]

    if not allowed_batch_ids:
        return []

    query = db.query(Student).filter(Student.batch_id.in_(allowed_batch_ids), Student.deleted_at == None)

    if status_filter:
        try:
            status_enum = StudentStatus(status_filter)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid status_filter '{status_filter}'.")
        query = query.filter(Student.status == status_enum)

    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            (Student.name.ilike(search_pattern)) | (Student.phone_number.ilike(search_pattern))
        )

    students = query.order_by(Student.created_at.desc()).all()
    results = []

    for s in students:
        fields = db.query(ExtractedField).filter(ExtractedField.student_id == s.id).all()
        filled = len({f.field_name for f in fields if f.value and f.value.strip().upper() != "NOT_FOUND"})
        pct = min(100, int((filled / 52) * 100)) if filled else 0
        results.append(StudentItemResponse(
            id=s.id,
            batch_id=s.batch_id,
            batch_name=s.batch.name if s.batch else "",
            name=s.name,
            phone_number=s.phone_number,
            status=s.status.value,
            completed_fields_count=filled,
            total_fields_count=52,
            completion_percentage=pct,
            created_at=s.created_at
        ))
    return results

@router.get("/students/{id}/review")
def get_student_review_data(
    id: str,
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    student = db.query(Student).filter(Student.id == id, Student.deleted_at == None).first()
    if not student or student.batch.teacher_id != teacher_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found or access forbidden")

    documents = db.query(Document).filter(Document.student_id == id, Document.deleted_at == None).all()
    doc_list = []
    for d in documents:
        signed_url = storage_service.generate_signed_url(d.id, expires_in_minutes=15)
        doc_list.append({
            "id": d.id,
            "document_type": d.document_type.value,
            "original_filename": d.original_filename,
            "mime_type": d.mime_type,
            "quality_status": d.quality_status,
            "quality_message": d.quality_message,
            "status": d.status.value,
            "signed_url": signed_url,
            "version": d.version,
            "uploaded_at": d.uploaded_at
        })

    revision_reason = None
    if student.status == StudentStatus.REVISIONS_REQUESTED:
        latest_rev = db.query(AuditLog).filter(
            AuditLog.student_id == id,
            AuditLog.action == "REVISION_REQUESTED"
        ).order_by(AuditLog.timestamp.desc()).first()
        if latest_rev:
            revision_reason = latest_rev.reason

    fields = db.query(ExtractedField).filter(ExtractedField.student_id == id).all()
    field_list = []
    for f in fields:
        field_list.append({
            "id": f.id,
            "field_name": f.field_name,
            "display_name": f.display_name,
            "category": f.category,
            "data_type": f.data_type,
            "value": f.value,
            "confidence_score": f.confidence_score,
            "source_document_type": f.source_document_type,
            "is_verified": f.is_verified,
            "has_validation_conflict": f.has_validation_conflict,
            "validation_error_message": f.validation_error_message,
            "edited_by_student": f.edited_by_student,
            "edited_by_teacher": f.edited_by_teacher
        })

    return {
        "student": {
            "id": student.id,
            "name": student.name,
            "phone_number": student.phone_number,
            "status": student.status.value,
            "batch_name": student.batch.name,
            "revision_reason": revision_reason
        },
        "documents": doc_list,
        "fields": field_list
    }

@router.patch("/profile-fields/{field_id}")
def update_profile_field(
    field_id: str,
    payload_data: ProfileFieldUpdate,
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    field = db.query(ExtractedField).filter(ExtractedField.id == field_id).first()
    if not field or field.student.deleted_at is not None or field.student.batch.teacher_id != teacher_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Field not found or access denied")

    old_val = field.value
    field.value = payload_data.value
    field.is_verified = payload_data.is_verified
    field.edited_by_teacher = True
    field.verified_by = user["name"] if payload_data.is_verified else None
    field.verified_at = datetime.now(timezone.utc) if payload_data.is_verified else None

    audit_service.log_event(
        db, actor=user["name"], actor_role="teacher",
        student_id=field.student_id, action="TEACHER_EDITED_FIELD",
        field=field.field_name, old_value=old_val, new_value=payload_data.value
    )
    db.commit()
    validation_service.validate_student_fields(db, field.student_id)
    return {"message": "Field updated successfully"}

@router.post("/students/{id}/approve")
def approve_student_profile(
    id: str,
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    student = db.query(Student).filter(Student.id == id, Student.deleted_at == None).first()
    if not student or student.batch.teacher_id != teacher_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found or access forbidden")

    if student.status == StudentStatus.INVITED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot approve an invited student who has not uploaded documents or submitted a profile."
        )

    # Re-run validation before approval gate check
    validation_service.validate_student_fields(db, id)

    conflicts = db.query(ExtractedField).filter(
        ExtractedField.student_id == id,
        ExtractedField.has_validation_conflict == True
    ).count()

    if conflicts > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot approve profile: {conflicts} validation conflict(s) remain unresolved."
        )

    now = datetime.now(timezone.utc)
    db.query(ExtractedField).filter(ExtractedField.student_id == id).update({
        "is_verified": True,
        "verified_by": user["name"],
        "verified_at": now
    })
    db.query(Document).filter(
        Document.student_id == id,
        Document.deleted_at == None,
        Document.status.in_([DocumentStatus.EXTRACTED, DocumentStatus.VALID])
    ).update({"status": DocumentStatus.VERIFIED}, synchronize_session=False)

    student.status = StudentStatus.APPROVED
    audit_service.log_event(
        db, actor=user["name"], actor_role="teacher",
        student_id=student.id, action="STUDENT_APPROVED",
        reason="Teacher approved student profile"
    )
    db.commit()
    return {"message": "Student profile approved successfully."}

@router.post("/students/{id}/request-revision")
def request_student_revision(
    id: str,
    payload_data: RevisionRequest,
    user: dict = Depends(require_teacher),
    db: Session = Depends(get_db)
):
    teacher_id = user["sub"]
    student = db.query(Student).filter(Student.id == id, Student.deleted_at == None).first()
    if not student or student.batch.teacher_id != teacher_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found or access forbidden")

    clean_reason = payload_data.reason.strip()
    if not clean_reason:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Revision reason is required.")

    student.status = StudentStatus.REVISIONS_REQUESTED
    audit_service.log_event(
        db, actor=user["name"], actor_role="teacher",
        student_id=student.id, action="REVISION_REQUESTED",
        field=payload_data.affected_field_name,
        reason=clean_reason
    )
    db.commit()
    return {"message": "Revision request sent to student."}
