import os
import uuid
import jwt
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status
from app.core.config import settings

class StorageService:
    def __init__(self, storage_path: str = settings.STORAGE_PATH):
        self.storage_path = storage_path
        os.makedirs(self.storage_path, exist_ok=True)

    def save_file(self, student_id: str, document_type: str, file_bytes: bytes, extension: str) -> str:
        student_dir = os.path.join(self.storage_path, student_id)
        os.makedirs(student_dir, exist_ok=True)
        filename = f"{document_type}_{uuid.uuid4().hex[:8]}{extension}"
        file_path = os.path.join(student_dir, filename)
        with open(file_path, "wb") as f:
            f.write(file_bytes)
        return file_path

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
