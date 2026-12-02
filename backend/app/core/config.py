import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

BASE_DIR = Path(__file__).resolve().parent.parent.parent
IS_VERCEL = bool(os.getenv("VERCEL"))

class Settings(BaseSettings):
    PROJECT_NAME: str = "DocMind AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "docmind-super-secret-key-production-change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day

    # CORS
    CORS_ORIGINS: List[str] = [
        "https://docmind-ai-2026.web.app",
        "https://docmind-ai-2026.firebaseapp.com",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Database (SQLite locally, or PostgreSQL/Supabase via DATABASE_URL)
    DATABASE_URL: str = (
        "sqlite:////tmp/docmind.db"
        if IS_VERCEL
        else f"sqlite:///{(BASE_DIR / 'docmind.db').as_posix()}"
    )
    DATABASE_SCHEMA: str = "docmind"

    # File Storage ("local" or "supabase")
    STORAGE_PROVIDER: str = "local"
    STORAGE_PATH: str = "/tmp/docmind_storage" if IS_VERCEL else str(BASE_DIR / "storage")
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_STORAGE_BUCKET: str = "docmind-documents"

    MAX_FILE_SIZE_MB: int = 5
    ALLOWED_EXTENSIONS: List[str] = [".pdf", ".jpg", ".jpeg", ".png"]

    # Security, OTP & Real-World Mode
    OTP_EXPIRE_MINUTES: int = 10
    OTP_MAX_ATTEMPTS: int = 3
    DEVELOPMENT_MODE: bool = False
    SEED_DEMO_DATA: bool = False

    # SMS Provider ("twilio", "msg91", or "")
    SMS_PROVIDER: str = ""
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""
    MSG91_AUTH_KEY: str = ""
    MSG91_TEMPLATE_ID: str = ""

    # Extraction Confidence Thresholds
    CONFIDENCE_HIGH: float = 0.90
    CONFIDENCE_MEDIUM: float = 0.70

    model_config = SettingsConfigDict(case_sensitive=True, env_file=".env")

settings = Settings()

if settings.STORAGE_PROVIDER == "local":
    os.makedirs(settings.STORAGE_PATH, exist_ok=True)
