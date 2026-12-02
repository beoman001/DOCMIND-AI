import io
import pandas as pd
from typing import List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.student import Student, StudentStatus
from app.models.profile import ExtractedField

def _build_export_rows(db: Session, batch_id: str) -> List[dict]:
    # Enforce Rule: Only APPROVED & ETLAB_EXPORTED students can enter ETLAB export
    approved_students = db.query(Student).filter(
        Student.batch_id == batch_id,
        Student.status.in_([StudentStatus.APPROVED, StudentStatus.ETLAB_EXPORTED]),
        Student.deleted_at == None
    ).all()

    if not approved_students:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No VERIFIED + APPROVED students found in this batch for ETLAB export."
        )

    rows = []
    for s in approved_students:
        fields = db.query(ExtractedField).filter(
            ExtractedField.student_id == s.id,
            ExtractedField.is_verified == True
        ).all()

        # Prefer teacher-edited / higher confidence non-NOT_FOUND values when multiple provenance rows exist
        sorted_fields = sorted(
            fields,
            key=lambda f: (bool(f.edited_by_teacher), f.confidence_score or 0.0),
        )
        field_map = {}
        for f in sorted_fields:
            if f.value and f.value.strip().upper() != "NOT_FOUND":
                field_map[f.field_name] = f.value

        row = {
            "student_id": s.id,
            "student_name": field_map.get("student_name", s.name),
            "phone_number": s.phone_number,
            "date_of_birth": field_map.get("date_of_birth", ""),
            "gender": field_map.get("gender", ""),
            "aadhaar_number": field_map.get("aadhaar_number", ""),
            "email": field_map.get("email", ""),
            "address": field_map.get("address", ""),
            "pincode": field_map.get("pincode", ""),
            "community": field_map.get("community", ""),
            "annual_income": field_map.get("annual_income", ""),
            "keam_roll_num": field_map.get("keam_application_number", ""),
            "keam_rank": field_map.get("keam_rank", ""),
            "twelfth_percentage": field_map.get("twelfth_percentage", ""),
            "status": "VERIFIED_AND_APPROVED"
        }
        rows.append(row)

        s.status = StudentStatus.ETLAB_EXPORTED

    db.commit()
    return rows

class EtlabExporter:
    def export(self, db: Session, batch_id: str):
        raise NotImplementedError

class CsvEtlabExporter(EtlabExporter):
    def export(self, db: Session, batch_id: str) -> str:
        data = _build_export_rows(db, batch_id)
        df = pd.DataFrame(data)
        return df.to_csv(index=False)

class ExcelEtlabExporter(EtlabExporter):
    def export(self, db: Session, batch_id: str) -> bytes:
        data = _build_export_rows(db, batch_id)
        df = pd.DataFrame(data)
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="ETLAB_Student_Import")
        return output.getvalue()

csv_etlab_exporter = CsvEtlabExporter()
excel_etlab_exporter = ExcelEtlabExporter()
