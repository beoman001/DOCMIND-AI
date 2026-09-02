import os
from PIL import Image
from app.core.config import settings

class QualityCheckService:
    @staticmethod
    def validate_document(file_bytes: bytes, filename: str, mime_type: str):
        file_size = len(file_bytes)
        ext = os.path.splitext(filename)[1].lower()

        # Size check
        max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
        if file_size > max_bytes:
            return {
                "passed": False,
                "message": f"File size ({file_size / (1024*1024):.2f}MB) exceeds maximum permitted limit of {settings.MAX_FILE_SIZE_MB}MB."
            }

        # Format check
        if ext not in settings.ALLOWED_EXTENSIONS:
            return {
                "passed": False,
                "message": f"Unsupported file type '{ext}'. Supported formats: PDF, JPG, JPEG, PNG."
            }

        # Image resolution & readability check (for image files)
        if ext in [".jpg", ".jpeg", ".png"]:
            try:
                from io import BytesIO
                image = Image.open(BytesIO(file_bytes))
                width, height = image.size
                if width < 300 or height < 300:
                    return {
                        "passed": False,
                        "message": "Image resolution is too low. Please upload a clear document image (minimum 300x300 pixels)."
                    }
            except Exception:
                return {
                    "passed": False,
                    "message": "Unable to read image file. The file may be corrupt or invalid."
                }

        return {
            "passed": True,
            "message": "Document quality check passed."
        }

quality_check_service = QualityCheckService()
