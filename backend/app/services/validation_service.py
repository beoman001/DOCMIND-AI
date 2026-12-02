import re
from typing import List, Dict
from sqlalchemy.orm import Session
from app.models.profile import ExtractedField

def _normalize_date_for_compare(val: str) -> str:
    val = val.strip()
    m_dmy = re.match(r"^(\d{2})/(\d{2})/(\d{4})$", val)
    if m_dmy:
        return f"{m_dmy.group(3)}-{m_dmy.group(2)}-{m_dmy.group(1)}"
    return val

class ValidationService:
    @staticmethod
    def validate_student_fields(db: Session, student_id: str):
        fields = db.query(ExtractedField).filter(ExtractedField.student_id == student_id).all()

        # 1. Format & Rule Validation
        for f in fields:
            f.has_validation_conflict = False
            f.validation_error_message = None

            if not f.value or f.value.strip().upper() == "NOT_FOUND":
                continue

            val = f.value.strip()

            # Phone validation
            if f.data_type == "phone":
                clean_phone = val.replace(" ", "").replace("-", "")
                if not re.match(r"^\+?\d{10,12}$", clean_phone):
                    f.has_validation_conflict = True
                    f.validation_error_message = "Invalid phone number format."

            # Date format validation (DD/MM/YYYY or YYYY-MM-DD or YYYY)
            elif f.data_type == "date":
                if not re.match(r"^(\d{2}/\d{2}/\d{4}|\d{4}-\d{2}-\d{2}|\d{4})$", val):
                    f.has_validation_conflict = True
                    f.validation_error_message = "Invalid date format (expected DD/MM/YYYY)."

            # Email validation
            elif f.data_type == "email":
                if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", val):
                    f.has_validation_conflict = True
                    f.validation_error_message = "Invalid email format."

            # Number validation
            elif f.data_type == "number":
                try:
                    float(val)
                except ValueError:
                    f.has_validation_conflict = True
                    f.validation_error_message = "Expected a numeric value."

            # Pincode validation
            elif f.field_name == "pincode":
                if not re.match(r"^\d{6}$", val):
                    f.has_validation_conflict = True
                    f.validation_error_message = "Pincode must be 6 digits."

        # 2. Cross-Document Consistency Validation
        # Compare overlapping fields (e.g. date_of_birth from Aadhaar vs 12th vs KEAM)
        dob_fields = [f for f in fields if f.field_name == "date_of_birth" and f.value and f.value.strip().upper() != "NOT_FOUND"]
        if len(dob_fields) > 1:
            normalized_dobs = set(_normalize_date_for_compare(f.value) for f in dob_fields)
            if len(normalized_dobs) > 1:
                raw_values = sorted(set(f.value.strip() for f in dob_fields))
                for f in dob_fields:
                    f.has_validation_conflict = True
                    f.validation_error_message = f"Cross-document discrepancy: Date of Birth differs across documents ({', '.join(raw_values)})."

        name_fields = [f for f in fields if f.field_name == "student_name" and f.value and f.value.strip().upper() != "NOT_FOUND"]
        if len(name_fields) > 1:
            clean_names = set(re.sub(r"\s+", " ", f.value.strip().upper()) for f in name_fields)
            if len(clean_names) > 1:
                for f in name_fields:
                    f.has_validation_conflict = True
                    f.validation_error_message = "Cross-document discrepancy: Student Name spelling differs across documents."

        db.commit()
        return True

validation_service = ValidationService()
