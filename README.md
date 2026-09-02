# DocMind AI — Production-Quality Student Document & ETLAB Data Pipeline

**Tagline**: *From Documents to Verified Student Data.*  
**Core Principle**: *AI extracts. Validation checks. Humans approve. Only approved data becomes final.*

DocMind AI is a production-quality, full-stack SaaS web application designed for colleges to automate student document processing, field extraction, canonical schema validation, teacher verification, and ETLAB bulk export.

> **Origin Story**: DocMind AI was inspired by listening to college teachers share how tedious and time-consuming it is to manually read student documents, extract data, check for errors, and type student information line-by-line into college management systems like ETLAB.

---

## 🌐 Live Application & Links

- **Live Production App (Firebase Hosting)**: [https://docmind-ai-2026.web.app](https://docmind-ai-2026.web.app)
- **GitHub Repository**: [https://github.com/beoman001/docmind-ai](https://github.com/beoman001/docmind-ai)
- **Firebase Project Console**: [https://console.firebase.google.com/project/docmind-ai-2026/overview](https://console.firebase.google.com/project/docmind-ai-2026/overview)

---

## 🔑 Demo Access & User Portals

### 1. Teacher / Admin Portal
- **Access**: Open [https://docmind-ai-2026.web.app](https://docmind-ai-2026.web.app) and select the **Teacher / Admin Login** tab.
- **Email**: `teacher@docmind.edu`
- **Password**: `admin123`
- **Features**: Real-time DB dashboard statistics, batch/class management, student roster with search & filters, Desktop Split-Screen Review workspace, Mobile Stacked Review assistant, field editing & verification, revision requesting, student profile approval gate, ETLAB CSV/XLSX export, immutable audit trail.

### 2. Student Portal
- **Access**: Open [https://docmind-ai-2026.web.app](https://docmind-ai-2026.web.app) (default **Student Portal OTP** tab).
- **Demo Phone Number**: `+919876543211` (*Beon Binesh*)
- **OTP Code**: Enter the 6-digit OTP code displayed in the Dev Mode banner (e.g. `123456`).
- **Features**: Mobile-first document checklist, document upload (PDF/JPG/PNG max 5MB) with image quality check, 5-step Supplementary Intake Form, review extracted 52-field canonical profile & propose corrections, submit profile to teacher.

---

## 🚀 Key Highlights & Architecture

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide React icons, Vite.
- **Backend**: Python 3.12, FastAPI, SQLAlchemy ORM, SQLite / PostgreSQL support, Pydantic V2, ReportLab PDF Generator, Pandas & OpenPyXL.
- **Verification Engine**: 52-field canonical validation, Aadhaar format & PII masking (`XXXX XXXX 1234`), date format checks, multi-document cross-validation (comparing DOB and name spellings across Aadhaar, 12th Marklist, and KEAM Memos).
- **ETLAB Exporter**: `CsvEtlabExporter` & `ExcelEtlabExporter` enforcing the human gate rule (**ONLY VERIFIED + APPROVED data can enter final export**).
- **Security & Authorization**: Phone OTP authentication (SHA-256 hashed, 10-min expiry, 3 attempt limits, 30s rate-limiting), JWT Bearer tokens, strict role-based access control, 15-minute tokenized signed URLs for private document streaming.

---

## 🧪 Automated Test Suite (17 Tests Passed)

Location: [`backend/tests/`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/backend/tests)

- `test_auth.py` — OTP generation, hashing, rate limiting, expiry, attempt limits.
- `test_authorization.py` — Role-based authorization boundaries & IDOR isolation.
- `test_etlab_export.py` — ETLAB CSV & XLSX exports with human gate enforcement.
- `test_pdf_generation.py` — ReportLab Student Profile PDF generator.
- `test_quality_check.py` — File size & format validation rules.
- `test_state_machine.py` — Enforced student status transitions.
- `test_validation.py` — Document schemas & Aadhaar PII masking.
- `test_audit_logs.py` — Immutable audit logging endpoint.

---

## 📁 Documentation Index

- [`docs/ARCHITECTURE.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/ARCHITECTURE.md) — System architecture, module dependencies, state machines.
- [`docs/DATABASE.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/DATABASE.md) — Entity-relationship schemas & state enums.
- [`docs/SECURITY.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/SECURITY.md) — Threat model, OTP rate-limiting, PII protection & authorization matrix.
- [`docs/ETLAB_INTEGRATION.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/ETLAB_INTEGRATION.md) — Export schemas & human approval gate.
- [`docs/EXTRACTION.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/EXTRACTION.md) — Extraction engine schemas & confidence scoring rules.
