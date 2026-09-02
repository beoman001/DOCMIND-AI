# DocMind AI — System Architecture

DocMind AI is structured as a decoupled full-stack SaaS application with a clean service-layer architecture.

## System Overview

```
 [ React 18 + TS + Tailwind Frontend ] (http://localhost:5173)
                 │  REST APIs / JWT
                 ▼
 [ FastAPI Application Server ] (http://localhost:8000)
   ├── Auth Engine (OTP, JWT, Bcrypt)
   ├── File Storage Service (Tokenized Signed URLs)
   ├── Document Quality Checker (Size, Format, Blur)
   ├── Extraction Service Adapter (Document-specific Schemas)
   ├── Validation Service (52-Field Canonical & Cross-Doc Check)
   ├── ETLAB Exporter (CSV & Excel)
   ├── PDF Generation Service (ReportLab)
   └── Immutable Audit Service
                 │  SQLAlchemy ORM
                 ▼
     [ SQLite / PostgreSQL Database ]
```

## Core State Machine

### Student Status State Transitions
`INVITED` ➔ `DRAFT` ➔ `SUBMITTED` ➔ `UNDER_REVIEW` ➔ `APPROVED` ➔ `ETLAB_EXPORTED`  
*Revision Path*: `UNDER_REVIEW` ➔ `REVISIONS_REQUESTED` ➔ `DRAFT` ➔ `SUBMITTED`

### Document Status State Transitions
`NOT_UPLOADED` ➔ `UPLOADED` ➔ `PROCESSING` ➔ `EXTRACTED` ➔ `VERIFIED`  
*Failure Path*: `PROCESSING` ➔ `NEEDS_REUPLOAD`
