import re
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.models.profile import ExtractedField

class ValidationService:
    @staticmethod
    def validate_student_fields(db: Session, student_id: str):
        fields = db.query(ExtractedField).filter(ExtractedField.student_id == student_id).all()
        field_dict: Dict[str, List[ExtractedField]] = {}
        for f in fields:
            if f.field_name not in field_dict:
                field_dict[f.field_name] = []
            field_dict[f.field_name].append(f)

        # 1. Format & Rule Validation
        for f in fields:
            f.has_validation_conflict = False
            f.validation_error_message = None

            if not f.value or f.value.upper() == "NOT_FOUND":
                continue

            # Phone validation
            if f.data_type == "phone":
                clean_phone = f.value.replace(" ", "").replace("-", "")
                if not re.match(r"^\+?\d{10,12}$", clean_phone):
                    f.has_validation_conflict = True
                    f.validation_error_message = "Invalid phone number format."

            # Date format validation (DD/MM/YYYY or YYYY-MM-DD)
            elif f.data_type == "date":
                if not re.match(r"^(\d{2}/\d{2}/\d{4}|\d{4}-\d{2}-\d{2}|\d{4})$", f.value):
                    f.has_validation_conflict = True
                    f.validation_error_message = "Invalid date format (expected DD/MM/YYYY)."

            # Pincode validation
            elif f.field_name == "pincode":
                if not re.match(r"^\d{6}$", f.value):
                    f.has_validation_conflict = True
                    f.validation_error_message = "Pincode must be 6 digits."

        # 2. Cross-Document Consistency Validation (Section 58)
        # Compare overlapping fields (e.g. date_of_birth from Aadhaar vs 12th vs KEAM)
        dob_fields = [f for f in fields if f.field_name == "date_of_birth" and f.value and f.value != "NOT_FOUND"]
        if len(dob_fields) > 1:
            values = set(f.value for f in dob_fields)
            if len(values) > 1:
                # Conflict detected!
                for f in dob_fields:
                    f.has_validation_conflict = True
                    f.validation_error_message = f"Cross-document discrepancy: Date of Birth differs across documents ({', '.join(values)})."

        name_fields = [f for f in fields if f.field_name == "student_name" and f.value and f.value != "NOT_FOUND"]
        if len(name_fields) > 1:
            clean_names = set(f.value.strip().upper() for f in name_fields)
            if len(clean_names) > 1:
                for f in name_fields:
                    f.has_validation_conflict = True
                    f.validation_error_message = f"Cross-document discrepancy: Student Name spelling differs across documents."

        db.commit()
        return True

validation_service = ValidationService()
