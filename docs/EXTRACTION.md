# DocMind AI — Extraction Architecture & Confidence Engine

## Extraction Schemas

DocMind AI uses document-specific extraction schemas:

- **KEAM Memo**: candidate_name, keam_application_number, keam_rank, course_allotted, admission_category, date_of_birth.
- **12th Marklist**: student_name, date_of_birth, school_name, twelfth_pass_year, twelfth_total_marks, twelfth_percentage.
- **Aadhaar**: student_name, date_of_birth, gender, aadhaar_number (masked: `XXXX XXXX 1234`), address, pincode.
- **Community Certificate**: community, social_category, community_cert_number.
- **Income Certificate**: annual_income, income_cert_number.

## Confidence Thresholds

- **High Confidence (>= 0.90)**: Automatic field population.
- **Medium Confidence (0.70 - 0.89)**: Highlighted for review.
- **Low Confidence (< 0.70)**: Flagged for human verification.

## Anti-Hallucination Rule

If OCR cannot find a value, AI returns `null` or `NOT_FOUND`. AI never guesses sensitive identity data.
