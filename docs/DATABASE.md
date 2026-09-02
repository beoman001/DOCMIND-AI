# DocMind AI — Database Architecture

The database is built on SQLAlchemy ORM supporting both SQLite and PostgreSQL.

## Entities & Relationships

1. **Teacher**: Primary account table for college faculty (`id`, `name`, `email`, `phone`, `password_hash`).
2. **Batch**: Classes/batches created by teachers (`id`, `teacher_id`, `name`, `academic_year`).
3. **Student**: Student profile header (`id`, `batch_id`, `name`, `phone_number`, `status`).
4. **Document**: Uploaded document records (`id`, `student_id`, `document_type`, `storage_path`, `original_filename`, `mime_type`, `file_size`, `status`, `quality_status`, `version`).
5. **DocumentRequirement**: Required document checklist rules (`id`, `document_type`, `required`, `applicable_condition`).
6. **ExtractedField**: Canonical 52-field profile data with provenance (`id`, `student_id`, `field_name`, `value`, `confidence_score`, `source_document_id`, `is_verified`, `has_validation_conflict`).
7. **AuditLog**: Immutable audit log entries (`id`, `actor`, `actor_role`, `student_id`, `action`, `field`, `old_value`, `new_value`, `timestamp`).
8. **PhoneOTP**: Hashed OTP verification tokens (`id`, `phone_number`, `otp_hash`, `expires_at`, `attempts`, `is_used`).
