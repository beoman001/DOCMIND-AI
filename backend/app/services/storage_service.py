import os
import uuid
import httpx
import jwt
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status
from app.core.config import settings

class StorageService:
    def __init__(self, storage_path: str = settings.STORAGE_PATH):
        self.storage_path = storage_path
        if settings.STORAGE_PROVIDER == "local":
            os.makedirs(self.storage_path, exist_ok=True)

    def save_file(self, student_id: str, document_type: str, file_bytes: bytes, extension: str, mime_type: str = "application/octet-stream") -> str:
        filename = f"{document_type}_{uuid.uuid4().hex[:8]}{extension}"
        if settings.STORAGE_PROVIDER == "supabase":
            if not (settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY):
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Supabase Storage is not configured on the server."
                )
            object_path = f"{student_id}/{filename}"
            base = settings.SUPABASE_URL.rstrip("/")
            bucket = settings.SUPABASE_STORAGE_BUCKET
            resp = httpx.post(
                f"{base}/storage/v1/object/{bucket}/{object_path}",
                headers={
                    "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                    "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                    "Content-Type": mime_type,
                    "x-upsert": "true",
                },
                content=file_bytes,
                timeout=20.0,
            )
            if resp.status_code >= 400:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Failed to upload file to Supabase Storage ({resp.status_code})."
                )
            return f"supabase://{bucket}/{object_path}"

        student_dir = os.path.join(self.storage_path, student_id)
        os.makedirs(student_dir, exist_ok=True)
        file_path = os.path.join(student_dir, filename)
        with open(file_path, "wb") as f:
            f.write(file_bytes)
        return file_path

    def read_file_bytes(self, storage_path: str) -> bytes:
        if storage_path.startswith("supabase://"):
            if not (settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY):
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Supabase Storage is not configured on the server."
                )
            rel = storage_path[len("supabase://"):]
            base = settings.SUPABASE_URL.rstrip("/")
            resp = httpx.get(
                f"{base}/storage/v1/object/authenticated/{rel}",
                headers={
                    "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                    "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                },
                timeout=20.0,
            )
            if resp.status_code == 404:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file not found.")
            if resp.status_code >= 400:
                raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Failed to retrieve document from storage.")
            return resp.content

        if not os.path.exists(storage_path):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file not found.")
        with open(storage_path, "rb") as f:
            return f.read()

    def generate_signed_url(self, document_id: str, expires_in_minutes: int = 15) -> str:
        expiration = datetime.now(timezone.utc) + timedelta(minutes=expires_in_minutes)
        payload = {
            "doc_id": document_id,
            "exp": expiration
        }
        token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        return f"/api/documents/{document_id}/file?token={token}"

    def verify_signed_url_token(self, document_id: str, token: str) -> bool:
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            return payload.get("doc_id") == document_id
        except jwt.PyJWTError:
            return False

storage_service = StorageService()
