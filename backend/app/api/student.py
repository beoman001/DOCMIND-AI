from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import require_student
from app.models.student import Student, StudentStatus
from app.models.document import Document, DocumentType, DocumentStatus, DocumentRequirement
from app.models.profile import ExtractedField
from app.schemas.student import (
    StudentProfileOverview,
    ChecklistItem,
    FieldSchema,
    FieldUpdateByStudent,
    SupplementaryIntakePayload,
)
from app.services.quality_service import quality_check_service
from app.services.storage_service import storage_service
from app.services.extraction_service import extraction_service
from app.services.validation_service import validation_service
from app.services.audit_service import audit_service
from app.models.audit import AuditLog

router = APIRouter(prefix="/student", tags=["Student Portal"])

LOCKED_STUDENT_STATUSES = {
    StudentStatus.UNDER_REVIEW,
    StudentStatus.APPROVED,
    StudentStatus.ETLAB_EXPORTED,
}

SUPPLEMENTARY_FIELD_DEFS = {
    "house_name": ("House Name / Door No.", "Address", "string"),
    "post_office": ("Post Office", "Address", "string"),
    "district": ("District", "Address", "string"),
    "state": ("State", "Address", "string"),
    "nationality": ("Nationality", "Personal", "string"),
    "religion": ("Religion", "Personal", "string"),
    "religion_category": ("Religion / Reservation Category", "Personal", "string"),
    "blood_group": ("Blood Group", "Personal", "string"),
    "father_name": ("Father's Full Name", "Parent", "string"),
    "mother_name": ("Mother's Full Name", "Parent", "string"),
    "parent_phone": ("Parent Phone Number", "Parent", "phone"),
    "guardian_name": ("Guardian Name", "Parent", "string"),
    "emergency_contact": ("Emergency Contact Number", "Contact", "phone"),
}

def _get_active_student_or_404(db: Session, student_id: str) -> Student:
    student = db.query(Student).filter(Student.id == student_id, Student.deleted_at == None).first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found")
    return student

def _ensure_student_editable(student: Student):
    if student.status in LOCKED_STUDENT_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Profile cannot be modified while status is {student.status.value}."
        )

@router.get("/me", response_model=StudentProfileOverview)
def get_student_me(
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    student = _get_active_student_or_404(db, student_id)

    # Document Checklist
    requirements = db.query(DocumentRequirement).order_by(DocumentRequirement.display_order).all()
    uploaded_docs = db.query(Document).filter(Document.student_id == student_id, Document.deleted_at == None).all()
    doc_map = {d.document_type.value: d for d in uploaded_docs}

    checklist = []
    for req in requirements:
        d = doc_map.get(req.document_type.value)
        status_val = d.status.value if d else "NOT_UPLOADED"
        quality_msg = d.quality_message if d else None
        checklist.append(ChecklistItem(
            document_type=req.document_type.value,
            display_name=req.document_type.value.replace("_", " ").title(),
            required=req.required,
            applicable_condition=req.applicable_condition,
            status=status_val,
            document_id=d.id if d else None,
            quality_message=quality_msg,
            updated_at=d.uploaded_at if d else None
        ))

    # Profile completion metrics (count distinct canonical fields so multi-doc provenance does not double-count)
    total_req_docs = sum(1 for r in requirements if r.required)
    uploaded_req_docs = sum(1 for r in checklist if r.required and r.status in ["EXTRACTED", "VERIFIED", "VALID"])

    fields = db.query(ExtractedField).filter(ExtractedField.student_id == student_id).all()
    total_fields = 52
    filled_names = {f.field_name for f in fields if f.value and f.value.strip().upper() != "NOT_FOUND"}
    verified_names = {f.field_name for f in fields if f.is_verified}
    fields_filled = len(filled_names)
    fields_verified = len(verified_names)

    # Calculate weighted percentage
    doc_score = (uploaded_req_docs / total_req_docs) * 50 if total_req_docs > 0 else 0
    field_score = (min(fields_filled, total_fields) / total_fields) * 50
    completion_pct = min(100, int(doc_score + field_score))

    # Check recent revision log if in REVISIONS_REQUESTED state
    revision_reason = None
    if student.status == StudentStatus.REVISIONS_REQUESTED:
        latest_rev = db.query(AuditLog).filter(
            AuditLog.student_id == student_id,
            AuditLog.action == "REVISION_REQUESTED"
        ).order_by(AuditLog.timestamp.desc()).first()
        if latest_rev:
            revision_reason = latest_rev.reason

    return StudentProfileOverview(
        id=student.id,
        name=student.name,
        phone_number=student.phone_number,
        status=student.status.value,
        batch_name=student.batch.name if student.batch else "",
        profile_completion_percentage=completion_pct,
        documents_uploaded_count=uploaded_req_docs,
        total_required_documents_count=total_req_docs,
        fields_filled_count=fields_filled,
        total_fields_count=total_fields,
        fields_verified_count=fields_verified,
        revision_reason=revision_reason,
        checklist=checklist
    )

@router.post("/documents")
def upload_student_document(
    document_type: str = Form(...),
    file: UploadFile = File(...),
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    student = _get_active_student_or_404(db, student_id)
    _ensure_student_editable(student)

    try:
        doc_type_enum = DocumentType(document_type)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid document_type '{document_type}'."
        )

    safe_filename = file.filename or "upload"
    file_bytes = file.file.read()
    quality = quality_check_service.validate_document(file_bytes, safe_filename, file.content_type or "")

    ext = "." + safe_filename.split(".")[-1].lower() if "." in safe_filename else ".png"
    mime_type = file.content_type or "application/octet-stream"
    file_path = storage_service.save_file(student_id, doc_type_enum.value, file_bytes, ext, mime_type=mime_type)

    existing_doc = db.query(Document).filter(
        Document.student_id == student_id,
        Document.document_type == doc_type_enum,
        Document.deleted_at == None
    ).first()

    version = (existing_doc.version + 1) if existing_doc else 1

    if existing_doc:
        existing_doc.deleted_at = datetime.now(timezone.utc)

    doc_status = DocumentStatus.EXTRACTED if quality["passed"] else DocumentStatus.NEEDS_REUPLOAD

    doc = Document(
        student_id=student_id,
        document_type=doc_type_enum,
        storage_path=file_path,
        original_filename=safe_filename,
        mime_type=file.content_type or "application/octet-stream",
        file_size=len(file_bytes),
        status=doc_status,
        quality_status="PASSED" if quality["passed"] else "FAILED",
        quality_message=quality["message"],
        version=version
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    audit_service.log_event(
        db, actor=user["name"], actor_role="student",
        student_id=student_id,
        action="DOCUMENT_REPLACED" if version > 1 else "DOCUMENT_UPLOADED",
        source_document_id=doc.id, reason=f"Uploaded {doc_type_enum.value} v{version}"
    )

    if quality["passed"]:
        extraction_res = extraction_service.extract_from_bytes(file_bytes, ext, doc_type_enum.value)
        for f_data in extraction_res["fields"]:
            existing_field = db.query(ExtractedField).filter(
                ExtractedField.student_id == student_id,
                ExtractedField.field_name == f_data["field_name"],
                ExtractedField.source_document_type == doc_type_enum.value
            ).first()

            if existing_field:
                existing_field.value = f_data["value"]
                existing_field.confidence_score = f_data["confidence_score"]
                existing_field.source_document_id = doc.id
                existing_field.is_verified = False
                existing_field.verified_by = None
                existing_field.verified_at = None
                existing_field.edited_by_student = False
                existing_field.edited_by_teacher = False
                existing_field.editable_by_student = (f_data["confidence_score"] < 0.90)
            else:
                new_field = ExtractedField(
                    student_id=student_id,
                    field_name=f_data["field_name"],
                    display_name=f_data["display_name"],
                    category=f_data["category"],
                    data_type=f_data["data_type"],
                    value=f_data["value"],
                    confidence_score=f_data["confidence_score"],
                    source_document_id=doc.id,
                    source_document_type=doc_type_enum.value,
                    editable_by_student=(f_data["confidence_score"] < 0.90)
                )
                db.add(new_field)

        doc.processed_at = datetime.now(timezone.utc)
        db.commit()
        validation_service.validate_student_fields(db, student_id)
        audit_service.log_event(
            db, actor="AI Extraction Engine", actor_role="system",
            student_id=student_id,
            action="EXTRACTION_COMPLETED",
            source_document_id=doc.id,
            reason=f"Extracted {len(extraction_res['fields'])} fields from {doc_type_enum.value}"
        )

    # Transition student status if INVITED
    if student.status == StudentStatus.INVITED:
        student.status = StudentStatus.DRAFT
        db.commit()

    return {
        "document_id": doc.id,
        "status": doc.status.value,
        "quality_status": doc.quality_status,
        "message": quality["message"]
    }

@router.get("/profile", response_model=List[FieldSchema])
def get_student_profile(
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    _get_active_student_or_404(db, student_id)
    fields = db.query(ExtractedField).filter(ExtractedField.student_id == student_id).all()
    return fields

def _upsert_student_field(
    db: Session,
    student_id: str,
    actor_name: str,
    field_name: str,
    proposed_value: str,
    reason: str | None = None,
    field_id: str | None = None,
):
    field = None
    if field_id:
        field = db.query(ExtractedField).filter(
            ExtractedField.id == field_id,
            ExtractedField.student_id == student_id
        ).first()
    else:
        field = db.query(ExtractedField).filter(
            ExtractedField.student_id == student_id,
            ExtractedField.field_name == field_name
        ).first()

    if not field:
        if field_name in SUPPLEMENTARY_FIELD_DEFS:
            display_name, category, data_type = SUPPLEMENTARY_FIELD_DEFS[field_name]
            field = ExtractedField(
                student_id=student_id,
                field_name=field_name,
                display_name=display_name,
                category=category,
                data_type=data_type,
                value=proposed_value,
                confidence_score=1.0,
                source_document_type="SUPPLEMENTARY_INTAKE",
                extraction_method="student_intake",
                edited_by_student=True,
                editable_by_student=True,
            )
            db.add(field)
            db.flush()
            audit_service.log_event(
                db, actor=actor_name, actor_role="student",
                student_id=student_id, action="STUDENT_EDITED_FIELD",
                field=field.field_name, old_value=None, new_value=proposed_value,
                reason=reason
            )
            return field
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Field '{field_name}' not found")

    old_val = field.value
    field.value = proposed_value
    field.edited_by_student = True
    field.is_verified = False
    field.verified_by = None
    field.verified_at = None

    audit_service.log_event(
        db, actor=actor_name, actor_role="student",
        student_id=student_id, action="STUDENT_EDITED_FIELD",
        field=field.field_name, old_value=old_val, new_value=proposed_value,
        reason=reason
    )
    return field

@router.patch("/profile")
def student_edit_field(
    payload_data: FieldUpdateByStudent,
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    student = _get_active_student_or_404(db, student_id)
    _ensure_student_editable(student)

    _upsert_student_field(
        db=db,
        student_id=student_id,
        actor_name=user["name"],
        field_name=payload_data.field_name,
        proposed_value=payload_data.proposed_value.strip(),
        reason=payload_data.reason,
        field_id=payload_data.field_id,
    )
    if student.status == StudentStatus.INVITED:
        student.status = StudentStatus.DRAFT
    db.commit()
    validation_service.validate_student_fields(db, student_id)
    return {"message": "Field update saved."}

@router.post("/intake")
def save_supplementary_intake(
    payload_data: SupplementaryIntakePayload,
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    student = _get_active_student_or_404(db, student_id)
    _ensure_student_editable(student)

    for key, val in payload_data.fields.items():
        if key not in SUPPLEMENTARY_FIELD_DEFS:
            continue
        _upsert_student_field(
            db=db,
            student_id=student_id,
            actor_name=user["name"],
            field_name=key,
            proposed_value=val.strip(),
            reason="Supplementary Intake Form Submission",
        )

    if student.status == StudentStatus.INVITED:
        student.status = StudentStatus.DRAFT
    db.commit()
    validation_service.validate_student_fields(db, student_id)
    return {"message": "Supplementary intake form saved successfully."}

@router.post("/submit")
def submit_student_profile(
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    student = _get_active_student_or_404(db, student_id)

    if student.status not in [StudentStatus.DRAFT, StudentStatus.REVISIONS_REQUESTED, StudentStatus.SUBMITTED]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Profile cannot be submitted in its current state")

    student.status = StudentStatus.UNDER_REVIEW
    audit_service.log_event(
        db, actor=user["name"], actor_role="student",
        student_id=student_id, action="PROFILE_SUBMITTED",
        reason="Student submitted profile for teacher review"
    )
    db.commit()
    return {"message": "Profile submitted successfully for teacher review.", "status": student.status.value}
