import os
from pydantic_settings import BaseSettings
from typing import Optional, List

class Settings(BaseSettings):
    PROJECT_NAME: str = "DocMind AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "docmind-super-secret-key-production-change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day

    # Database
    DATABASE_URL: str = "sqlite:////home/beoboy/.gemini/antigravity/scratch/docmind-ai/backend/docmind.db"

    # File Storage
    STORAGE_PROVIDER: str = "local"
    STORAGE_PATH: str = "/home/beoboy/.gemini/antigravity/scratch/docmind-ai/backend/storage"
    MAX_FILE_SIZE_MB: int = 5
    ALLOWED_EXTENSIONS: List[str] = [".pdf", ".jpg", ".jpeg", ".png"]

    # Security & OTP
    OTP_EXPIRE_MINUTES: int = 10
    OTP_MAX_ATTEMPTS: int = 3
    DEVELOPMENT_MODE: bool = True

    # Extraction Confidence Thresholds
    CONFIDENCE_HIGH: float = 0.90
    CONFIDENCE_MEDIUM: float = 0.70

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()

os.makedirs(settings.STORAGE_PATH, exist_ok=True)
