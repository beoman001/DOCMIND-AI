# DocMind AI — Security & PII Protection

DocMind AI implements strict security controls for academic SaaS platforms.

## Core Security Features

1. **Server-Side Authorization**: Every API endpoint verifies JWT claims. Students can ONLY access their own data. Teachers can ONLY access students in their own batches.
2. **Phone OTP Hashing**: OTPs are hashed using SHA-256 before storage. Raw OTPs are never stored or logged in production.
3. **OTP Rate-Limiting**: Enforces 30-second cooldown between requests and max 3 attempts per OTP.
4. **Aadhaar PII Masking**: Aadhaar numbers are displayed as `XXXX XXXX 1234`.
5. **Private Document Storage**: Files are stored outside web root. Previews are served via 15-minute tokenized signed URLs (`/api/documents/{id}/file?token=...`).
6. **Immutable Audit Trail**: All field modifications, uploads, verification events, and exports are immutably logged with actor, role, timestamp, and diffs.
