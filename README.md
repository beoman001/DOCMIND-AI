# DocMind AI — Production-Quality Student Document & ETLAB Data Pipeline

**Tagline**: *From Documents to Verified Student Data.*  
**Core Principle**: *AI extracts. Validation checks. Humans approve. Only approved data becomes final.*

DocMind AI is a production-quality, full-stack SaaS web application designed for colleges to automate student document processing, field extraction, canonical schema validation, teacher verification, and ETLAB bulk export.

---

## Access & Localhost URLs

- **Frontend Application (Vite/React)**: `http://localhost:5173`
- **Backend API & Swagger Documentation (FastAPI)**: `http://localhost:8000/docs`
- **Backend API Root**: `http://localhost:8000`

---

## User Roles & Demo Credentials

### 1. Teacher / Admin Portal
- **URL**: Navigate to `http://localhost:5173` and click **Teacher / Admin Login** tab.
- **Email**: `teacher@docmind.edu`
- **Password**: `admin123`
- **Features**: Dashboard metrics, Batch management, Student Roster, Desktop Split-Screen Review, Mobile Stacked Review, Field editing & verification, Revision requesting, Student profile approval, ETLAB CSV/XLSX export, Immutable audit trail.

### 2. Student Portal
- **URL**: Navigate to `http://localhost:5173` (default **Student Portal OTP** tab).
- **Demo Phone Number**: `+919876543211` (Beon Binesh)
- **OTP**: Enter the 6-digit OTP displayed in the Dev Mode banner (e.g. `123456`).
- **Features**: Mobile-first checklist, Document upload (PDF/JPG/PNG max 5MB) with image quality check, 5-step Supplementary Intake Form, Extracted 52-field canonical profile review & proposed edits, Profile submission for teacher review.

---

## Project Architecture & Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide React icons, Vite.
- **Backend**: Python 3.12, FastAPI, SQLAlchemy ORM, SQLite / PostgreSQL support, Pydantic V2, ReportLab PDF Generator, Pandas & OpenPyXL.
- **Security & Authorization**: Phone OTP authentication (SHA-256 hashed, 10-min expiry, max 3 attempt limit, 30s rate-limiting), JWT Bearer tokens, strict role-based access control, Aadhaar PII masking (`XXXX XXXX 1234`), 15-minute tokenized signed URLs for private document streaming.

---

## Quick Start & Running Locally

### 1. Start the Backend Server
```bash
cd backend
source venv/bin/activate
python run.py
```
*The backend API will run on `http://localhost:8000`.*

### 2. Start the Frontend Application
```bash
cd frontend
npm run dev
```
*The React web app will run on `http://localhost:5173`.*

---

## Testing & Verification

Run the automated backend test suite:
```bash
cd backend
PYTHONPATH=. ./venv/bin/pytest tests/
```

Tests cover:
- OTP generation, hashing, rate limiting, expiry
- Multi-tenant role authorization & IDOR isolation
- Document-specific schema extraction & confidence scoring
- 52-field canonical validation & cross-document consistency checks
- Enforced student state machine transitions

---

## Documentation Index

- [`docs/ARCHITECTURE.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/ARCHITECTURE.md) — System architecture, module dependencies, state machines.
- [`docs/DATABASE.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/DATABASE.md) — Entity-relationship schemas & state enums.
- [`docs/SECURITY.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/SECURITY.md) — Threat model, OTP rate-limiting, PII protection & authorization matrix.
- [`docs/ETLAB_INTEGRATION.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/ETLAB_INTEGRATION.md) — ETLAB export schema & human approval gate.
- [`docs/EXTRACTION.md`](file:///home/beoboy/.gemini/antigravity/scratch/docmind-ai/docs/EXTRACTION.md) — Extraction engine schemas & confidence scoring rules.
