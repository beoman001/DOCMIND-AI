import os
import shutil
import tempfile
import pytest

# Create isolated temp directory for test DB & file storage BEFORE app.main imports
_TEST_TMP_DIR = tempfile.mkdtemp(prefix="docmind_test_")
_TEST_DB_PATH = os.path.join(_TEST_TMP_DIR, "test_docmind.db")
_TEST_STORAGE_PATH = os.path.join(_TEST_TMP_DIR, "storage")
os.makedirs(_TEST_STORAGE_PATH, exist_ok=True)

os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH.replace(os.sep, '/')}"
os.environ["STORAGE_PATH"] = _TEST_STORAGE_PATH
os.environ["DEVELOPMENT_MODE"] = "true"
os.environ["SEED_DEMO_DATA"] = "true"

from app.core.config import settings
from app.services.storage_service import storage_service

settings.DATABASE_URL = os.environ["DATABASE_URL"]
settings.STORAGE_PATH = _TEST_STORAGE_PATH
settings.DEVELOPMENT_MODE = True
settings.SEED_DEMO_DATA = True
storage_service.storage_path = _TEST_STORAGE_PATH


@pytest.fixture(scope="session", autouse=True)
def cleanup_test_artifacts():
    yield
    from app.core.database import engine
    engine.dispose()
    shutil.rmtree(_TEST_TMP_DIR, ignore_errors=True)
