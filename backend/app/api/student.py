from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import require_student
from app.models.student import Student, StudentStatus
from app.models.document import Document, DocumentType, DocumentStatus, DocumentRequirement
from app.models.profile import ExtractedField
from app.schemas.student import StudentProfileOverview, ChecklistItem, FieldSchema, FieldUpdateByStudent
from app.services.quality_service import quality_check_service
from app.services.storage_service import storage_service
from app.services.extraction_service import extraction_service
from app.services.validation_service import validation_service
from app.services.audit_service import audit_service
from app.models.audit import AuditLog

router = APIRouter(prefix="/student", tags=["Student Portal"])

@router.get("/me", response_model=StudentProfileOverview)
def get_student_me(
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    student = db.query(Student).filter(Student.id == student_id, Student.deleted_at == None).first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found")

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

    # Profile completion metrics (Section 57: based on required docs + required fields + validation + verification)
    total_req_docs = sum(1 for r in requirements if r.required)
    uploaded_req_docs = sum(1 for r in checklist if r.required and r.status in ["EXTRACTED", "VERIFIED", "VALID"])

    fields = db.query(ExtractedField).filter(ExtractedField.student_id == student_id).all()
    total_fields = 52
    fields_filled = sum(1 for f in fields if f.value and f.value != "NOT_FOUND")
    fields_verified = sum(1 for f in fields if f.is_verified)

    # Calculate weighted percentage
    doc_score = (uploaded_req_docs / total_req_docs) * 50 if total_req_docs > 0 else 0
    field_score = (fields_filled / total_fields) * 50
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
    student = db.query(Student).filter(Student.id == student_id).first()

    file_bytes = file.file.read()
    quality = quality_check_service.validate_document(file_bytes, file.filename, file.content_type)

    ext = "." + file.filename.split(".")[-1].lower() if "." in file.filename else ".png"
    file_path = storage_service.save_file(student_id, document_type, file_bytes, ext)

    existing_doc = db.query(Document).filter(
        Document.student_id == student_id,
        Document.document_type == document_type,
        Document.deleted_at == None
    ).first()

    version = (existing_doc.version + 1) if existing_doc else 1

    if existing_doc:
        existing_doc.deleted_at = db.query(Document).filter(Document.id == existing_doc.id).first().uploaded_at

    doc_status = DocumentStatus.EXTRACTED if quality["passed"] else DocumentStatus.NEEDS_REUPLOAD

    doc = Document(
        student_id=student_id,
        document_type=document_type,
        storage_path=file_path,
        original_filename=file.filename,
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
        source_document_id=doc.id, reason=f"Uploaded {document_type} v{version}"
    )

    if quality["passed"]:
        # Execute Extraction Pipeline asynchronously / synchronously
        extraction_res = extraction_service.extract(file_path, document_type)
        for f_data in extraction_res["fields"]:
            existing_field = db.query(ExtractedField).filter(
                ExtractedField.student_id == student_id,
                ExtractedField.field_name == f_data["field_name"]
            ).first()

            if existing_field:
                existing_field.value = f_data["value"]
                existing_field.confidence_score = f_data["confidence_score"]
                existing_field.source_document_id = doc.id
                existing_field.source_document_type = document_type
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
                    source_document_type=document_type,
                    editable_by_student=(f_data["confidence_score"] < 0.90)
                )
                db.add(new_field)

        db.commit()
        # Run validation engine
        validation_service.validate_student_fields(db, student_id)

    # Transition student status if DRAFT/INVITED
    if student.status in [StudentStatus.INVITED]:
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
    fields = db.query(ExtractedField).filter(ExtractedField.student_id == student_id).all()
    return fields

@router.patch("/profile")
def student_edit_field(
    payload_data: FieldUpdateByStudent,
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    field = db.query(ExtractedField).filter(
        ExtractedField.student_id == student_id,
        ExtractedField.field_name == payload_data.field_name
    ).first()

    if not field:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Field not found")

    old_val = field.value
    field.value = payload_data.proposed_value
    field.edited_by_student = True

    audit_service.log_event(
        db, actor=user["name"], actor_role="student",
        student_id=student_id, action="STUDENT_EDITED_FIELD",
        field=field.field_name, old_value=old_val, new_value=payload_data.proposed_value,
        reason=payload_data.reason
    )
    db.commit()
    validation_service.validate_student_fields(db, student_id)
    return {"message": "Field update saved."}

@router.post("/submit")
def submit_student_profile(
    user: dict = Depends(require_student),
    db: Session = Depends(get_db)
):
    student_id = user["sub"]
    student = db.query(Student).filter(Student.id == student_id).first()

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
