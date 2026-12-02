from sqlalchemy import inspect, text
from sqlalchemy.orm import Session
from app.core.database import SessionLocal, Base, engine
from app.core.security import hash_password
from app.models.teacher import Teacher
from app.models.batch import Batch
from app.models.student import Student, StudentStatus
from app.models.document import DocumentRequirement, DocumentType, Document, DocumentStatus
from app.models.profile import ExtractedField
from app.models.audit import AuditLog

def _ensure_schema_updates():
    if engine.dialect.name == "sqlite":
        inspector = inspect(engine)
        if "audit_logs" in inspector.get_table_names():
            cols = {c["name"] for c in inspector.get_columns("audit_logs")}
            if "batch_id" not in cols:
                with engine.begin() as conn:
                    conn.execute(text("ALTER TABLE audit_logs ADD COLUMN batch_id VARCHAR(36)"))

def seed_database(include_demo: bool = False):
    Base.metadata.create_all(bind=engine)
    _ensure_schema_updates()
    db: Session = SessionLocal()

    try:
        # 1. Always ensure Document Requirements checklist rules exist
        if db.query(DocumentRequirement).count() == 0:
            reqs = [
                DocumentRequirement(document_type=DocumentType.KEAM_MEMO, required=True, display_order=1),
                DocumentRequirement(document_type=DocumentType.TWELFTH_MARKLIST, required=True, display_order=2),
                DocumentRequirement(document_type=DocumentType.AADHAAR, required=True, display_order=3),
                DocumentRequirement(document_type=DocumentType.COMMUNITY_CERTIFICATE, required=True, display_order=4),
                DocumentRequirement(document_type=DocumentType.INCOME_CERTIFICATE, required=True, display_order=5),
                DocumentRequirement(document_type=DocumentType.DISABILITY_CERTIFICATE, required=False, applicable_condition="if_applicable", display_order=6),
                DocumentRequirement(document_type=DocumentType.PASSPORT_PHOTO, required=True, display_order=7),
            ]
            db.add_all(reqs)
            db.commit()

        if not include_demo:
            return

        # 2. Seed Demo Teacher
        teacher = db.query(Teacher).filter(Teacher.email == "teacher@docmind.edu").first()
        if not teacher:
            teacher = Teacher(
                name="Prof. Sarah Jenkins",
                email="teacher@docmind.edu",
                phone="+919876543210",
                password_hash=hash_password("admin123")
            )
            db.add(teacher)
            db.commit()
            db.refresh(teacher)

        # 3. Seed Demo Batch
        batch = db.query(Batch).filter(Batch.name == "B.Tech CSE 2026").first()
        if not batch:
            batch = Batch(
                teacher_id=teacher.id,
                name="B.Tech CSE 2026",
                academic_year="2026"
            )
            db.add(batch)
            db.commit()
            db.refresh(batch)

        # 4. Seed Demo Students (Valid 10-digit Indian mobile numbers matching README & validation)
        demo_students = [
            {"name": "Beon Binesh", "phone": "+919876543211", "status": StudentStatus.UNDER_REVIEW},
            {"name": "Anita Sharma", "phone": "+919876543212", "status": StudentStatus.APPROVED},
            {"name": "Rahul Verma", "phone": "+919876543213", "status": StudentStatus.REVISIONS_REQUESTED},
            {"name": "Deepa Nair", "phone": "+919876543214", "status": StudentStatus.SUBMITTED},
            {"name": "George Joseph", "phone": "+919876543215", "status": StudentStatus.DRAFT},
        ]

        for s_info in demo_students:
            student = db.query(Student).filter(Student.phone_number == s_info["phone"]).first()
            if not student:
                student = Student(
                    batch_id=batch.id,
                    name=s_info["name"],
                    phone_number=s_info["phone"],
                    status=s_info["status"]
                )
                db.add(student)
                db.commit()
                db.refresh(student)

                # Seed sample fields for student
                sample_fields = [
                    ExtractedField(student_id=student.id, field_name="student_name", display_name="Student Name", category="Personal", data_type="string", value=s_info["name"].upper(), confidence_score=0.98, source_document_type="12TH_MARKLIST", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="date_of_birth", display_name="Date of Birth", category="Personal", data_type="date", value="15/11/2004", confidence_score=0.97, source_document_type="AADHAAR", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="gender", display_name="Gender", category="Personal", data_type="string", value="Male" if "Beon" in s_info["name"] or "Rahul" in s_info["name"] or "George" in s_info["name"] else "Female", confidence_score=0.99, source_document_type="AADHAAR", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="aadhaar_number", display_name="Aadhaar Number", category="Personal", data_type="string", value="XXXX XXXX 1098", confidence_score=0.98, source_document_type="AADHAAR", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="phone_number", display_name="Phone Number", category="Contact", data_type="phone", value=s_info["phone"], confidence_score=1.0, source_document_type="SUPPLEMENTARY_INTAKE", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="community", display_name="Community", category="Personal", data_type="string", value="Knanaya", confidence_score=0.71, source_document_type="COMMUNITY_CERTIFICATE", is_verified=(s_info["status"] == StudentStatus.APPROVED), editable_by_student=True),
                    ExtractedField(student_id=student.id, field_name="annual_income", display_name="Annual Income", category="Personal", data_type="number", value="180000", confidence_score=0.92, source_document_type="INCOME_CERTIFICATE", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="keam_rank", display_name="KEAM Rank", category="KEAM", data_type="number", value="4820", confidence_score=0.96, source_document_type="KEAM_MEMO", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="twelfth_percentage", display_name="12th Percentage", category="Academic", data_type="number", value="95.0", confidence_score=0.96, source_document_type="TWELFTH_MARKLIST", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="pincode", display_name="Pincode", category="Address", data_type="string", value="686001", confidence_score=0.95, source_document_type="AADHAAR", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                    ExtractedField(student_id=student.id, field_name="address", display_name="Address", category="Address", data_type="string", value="House No 42, Green Valley, Kottayam", confidence_score=0.88, source_document_type="AADHAAR", is_verified=(s_info["status"] == StudentStatus.APPROVED)),
                ]
                db.add_all(sample_fields)

                db.add(AuditLog(
                    actor="System Seed",
                    actor_role="system",
                    student_id=student.id,
                    action="STUDENT_CREATED",
                    reason="Development initial seed data"
                ))
                db.commit()

        print("Database successfully initialized and seeded!")
    finally:
        db.close()

if __name__ == "__main__":
    import sys
    seed_database(include_demo="--demo" in sys.argv)
