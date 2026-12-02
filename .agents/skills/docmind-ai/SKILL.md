---
name: docmind-ai
description: >-
  Project-specific guide for the DocMind AI full-stack application (FastAPI backend + React/Vite/TypeScript frontend).
  Use this skill when developing, debugging, testing, or modifying DocMind AI APIs, document extraction,
  validation, ETLAB exports, PDF generation, authentication, or frontend portals.
---

# DocMind AI Development & Debugging Skill

**Core Principle**: *AI extracts. Validation checks. Humans approve. Only approved data becomes final.*

DocMind AI automates college student document intake, OCR/rule-based field extraction, canonical validation, teacher split-screen verification, ReportLab PDF profile generation, and ETLAB CSV/XLSX bulk exports.

---

## Architecture Overview

```text
Frontend (React 18 + TypeScript + Tailwind + Vite @ :5173)
  └── Axios client (frontend/src/services/api.ts) -> /api proxy in dev or VITE_API_URL
        │  REST + JWT Bearer
        ▼
Backend (FastAPI + SQLAlchemy @ :8000)
  ├── Auth: Phone OTP (SHA-256, 10m expiry, 30s cooldown, 3 attempts) & Teacher Bcrypt+SHA256
  ├── Quality Check: Size <= 5MB, non-empty, allowed extensions (.pdf/.jpg/.jpeg/.png), %PDF header, >=300x300px images
  ├── Extraction: SmartRuleExtractorAdapter (pytesseract optional; anti-hallucination when OCR text exists)
  ├── Validation: Format rules + cross-document consistency (date_of_birth, student_name)
  ├── Storage: Local private files + 15-min JWT signed URLs (/api/documents/{id}/file?token=...)
  ├── Exports: CsvEtlabExporter, ExcelEtlabExporter (APPROVED/ETLAB_EXPORTED only), PdfGenerationService
  └── Audit: Immutable AuditLog (student-level & batch-level events)
        │
        ▼
Database: SQLite (backend/docmind.db by default) or PostgreSQL via DATABASE_URL
```

### State Machines

- **Student Status**:
  `INVITED` -> `DRAFT` -> `SUBMITTED` -> `UNDER_REVIEW` -> `APPROVED` -> `ETLAB_EXPORTED`
  Revision loop: `UNDER_REVIEW` -> `REVISIONS_REQUESTED` -> `DRAFT` / `SUBMITTED` -> `UNDER_REVIEW`
  Locked statuses (student edits & uploads blocked): `UNDER_REVIEW`, `APPROVED`, `ETLAB_EXPORTED`.
- **Document Status**:
  `UPLOADED` -> `PROCESSING` -> `EXTRACTED` -> `VERIFIED` (or `NEEDS_REUPLOAD` if quality check fails).

---

## Important Files

### Backend (`backend/`)
- Entry & Config:
  - `backend/run.py` — Uvicorn launcher (`0.0.0.0:8000`, reload enabled).
  - `backend/app/main.py` — FastAPI app, CORS, router registration, startup `create_all` + `seed_database()`.
  - `backend/app/core/config.py` — `Settings` (`BASE_DIR`-relative `DATABASE_URL` & `STORAGE_PATH`, `DEVELOPMENT_MODE`, OTP limits).
  - `backend/app/core/database.py` — SQLAlchemy engine, `SessionLocal`, `get_db`.
  - `backend/app/core/security.py` — JWT encode/decode, `require_teacher`, `require_student`, SHA-256+bcrypt password hashing.
  - `backend/app/seed.py` — Idempotent seed data + SQLite `audit_logs.batch_id` schema check.
- Models (`backend/app/models/`):
  - `teacher.py`, `batch.py`, `student.py`, `document.py`, `profile.py` (`ExtractedField`), `audit.py` (`AuditLog`), `otp.py` (`PhoneOTP`).
- APIs (`backend/app/api/`):
  - `auth.py` — `/api/auth/request-otp`, `/verify-otp`, `/teacher/login`, `/teacher/register`.
  - `student.py` — `/api/student/me`, `/documents` (upload), `/profile` (GET/PATCH), `/intake` (POST), `/submit` (POST).
  - `teacher.py` — `/api/teacher/dashboard`, `/batches`, `/students`, `/students/{id}/review`, `/profile-fields/{field_id}`, `/students/{id}/approve`, `/students/{id}/request-revision`.
  - `documents.py` — `/api/documents/{id}/file?token=...` (signed URL file streaming).
  - `exports.py` — `/api/exports/csv`, `/xlsx`, `/pdf/{student_id}` (teacher-owned batch/student enforced).
  - `audit.py` — `/api/audit/logs` (scoped to authenticated teacher's batches/students).
- Services (`backend/app/services/`):
  - `auth_service.py`, `quality_service.py`, `storage_service.py`, `extraction_service.py`, `validation_service.py`, `etlab_service.py`, `pdf_service.py`, `audit_service.py`.
- Tests (`backend/tests/` & `backend/pytest.ini`):
  - `conftest.py` (isolated temporary SQLite DB & storage per session), `test_auth.py`, `test_authorization.py`, `test_etlab_export.py`, `test_pdf_generation.py`, `test_quality_check.py`, `test_state_machine.py`, `test_validation.py`, `test_audit_logs.py`, `test_e2e_fixes.py`.

### Frontend (`frontend/`)
- Core: `src/App.tsx`, `src/types/index.ts`, `src/services/api.ts` (Axios + `resolveApiUrl` + 401 auto-logout), `src/context/AuthContext.tsx`, `src/context/ThemeContext.tsx`.
- Pages (`src/pages/`): `AuthPage.tsx`, `StudentDashboard.tsx`, `TeacherDashboard.tsx`, `TeacherReviewPage.tsx`, `ExportsPage.tsx`, `AuditLogsPage.tsx`.
- Components (`src/components/`):
  - `student/`: `DocumentChecklist.tsx`, `DocumentUploader.tsx`, `SupplementaryIntakeForm.tsx`.
  - `teacher/`: `SplitScreenReview.tsx`, `MobileTeacherReview.tsx`, `StudentRosterTable.tsx`, `MetricCard.tsx`.
  - `common/`: `Button.tsx`, `Modal.tsx`, `ProgressBar.tsx`, `StatusBadge.tsx`, `ConfidenceIndicator.tsx`.

---

## Common Commands

### Backend
```bash
# Install dependencies (from backend/)
pip install -r requirements.txt

# Re-seed local database
python -m app.seed

# Run backend dev server (from backend/)
python run.py

# Run full isolated test suite (from backend/)
pytest -v
```

### Frontend
```bash
# Install dependencies cleanly for current OS (from frontend/)
npm ci

# Start Vite dev server (proxies /api -> http://127.0.0.1:8000)
npm run dev

# Type-check & production build (output -> frontend/dist)
npm run build
```
*Windows PowerShell note*: If `npm` script execution is blocked by ExecutionPolicy, invoke `npm.cmd ci`, `npm.cmd run dev`, or `npm.cmd run build`.

---

## Demo Credentials (Seeded)
- **Teacher**: `teacher@docmind.edu` / `admin123`
- **Students (OTP login in `DEVELOPMENT_MODE=True`)**:
  - `+919876543211` (Beon Binesh — `UNDER_REVIEW`)
  - `+919876543212` (Anita Sharma — `APPROVED`)
  - `+919876543213` (Rahul Verma — `REVISIONS_REQUESTED`)
  - `+919876543214` (Deepa Nair — `SUBMITTED`)
  - `+919876543215` (George Joseph — `DRAFT`)

---

## Key Invariants & Known Issues / Debugging Tips

1. **Real-World Defaults (No Demo Shortcuts)**:
   - `DEVELOPMENT_MODE` and `SEED_DEMO_DATA` default to `False` in `backend/app/core/config.py`.
   - In production (`DEVELOPMENT_MODE=False`), `/api/auth/request-otp` requires `SMS_PROVIDER` (`twilio` or `msg91`) and returns `503` if unconfigured (never leaks `dev_otp`).
   - Run `python -m app.seed --demo` only for local development/QA seeding (`python -m app.seed` alone only seeds `DocumentRequirement` checklist rows).
2. **Authenticated File Downloads & Previews**:
   - Export endpoints (`/api/exports/csv`, `/xlsx`, `/pdf/{student_id}`) require `Authorization: Bearer <token>`. Never use `window.open('/api/exports/...')` directly — fetch via Axios with `responseType: 'blob'` and `URL.createObjectURL(...)`.
   - Document preview URLs (`signed_url`) end with `?token=<jwt>`, not `.pdf`. Always detect PDFs via `mime_type === 'application/pdf'` or `original_filename.toLowerCase().endsWith('.pdf')`, and resolve paths via `resolveApiUrl()`.
3. **Multi-Document Provenance & Cross-Document Validation**:
   - `ExtractedField` rows are keyed per `(student_id, field_name, source_document_type)`. Never overwrite fields across different document types; `validation_service.validate_student_fields()` compares `date_of_birth` and `student_name` across all uploaded documents.
   - Always re-run `validation_service.validate_student_fields(db, student_id)` after teacher edits (`PATCH /api/teacher/profile-fields/{field_id}`) and before approval (`POST /api/teacher/students/{id}/approve`) so resolved conflicts clear across sibling provenance rows.
4. **PDF & OCR Extraction (Anti-Hallucination)**:
   - Digital PDFs are parsed with `pypdf.PdfReader`; image uploads (`.jpg`/`.jpeg`/`.png`) use `pytesseract` (requires `tesseract-ocr` binary on host).
   - Unmatched fields strictly return `"NOT_FOUND"` (`confidence_score: 0.0`) — no hardcoded fallback data is ever invented.
5. **Cloud Deployment (Firebase Hosting + Vercel FastAPI + Supabase)**:
   - Frontend: Firebase Hosting (`firebase.json`, `https://docmind-ai-2026.web.app`), built with `VITE_API_URL` pointing to the Vercel backend.
   - Backend: Vercel Python runtime (`backend/api/index.py`, `backend/vercel.json`) using Supabase PostgreSQL (`DATABASE_URL`, schema `docmind`) and Supabase Storage (`STORAGE_PROVIDER=supabase`).
6. **OTP Rate Limit in Tests**:
   - `request_otp_service` enforces a 30-second cooldown per phone number (`429 Too Many Requests`). Tests requesting OTPs in the same session must use distinct phone numbers.
7. **Cross-Platform `node_modules`**:
   - If `frontend/node_modules` was copied from another OS (e.g., missing `@rollup/rollup-win32-x64-msvc` or `.bin/*.cmd` shims), remove `frontend/node_modules` and run `npm ci` (`npm.cmd ci` on Windows).
