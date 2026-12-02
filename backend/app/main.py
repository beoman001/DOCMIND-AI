from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.core.database import Base, engine
from app.api import auth, teacher, student, documents, exports, audit
from app.seed import seed_database

# Create database tables and initialize required reference data
Base.metadata.create_all(bind=engine)
seed_database(include_demo=settings.SEED_DEMO_DATA)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Production-Quality AI-Assisted Student Document & ETLAB Data Pipeline"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(teacher.router, prefix=settings.API_V1_STR)
app.include_router(student.router, prefix=settings.API_V1_STR)
app.include_router(documents.router, prefix=settings.API_V1_STR)
app.include_router(exports.router, prefix=settings.API_V1_STR)
app.include_router(audit.router, prefix=settings.API_V1_STR)

# Global friendly error handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print(f"[INTERNAL SERVER ERROR]: {exc}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": "Something went wrong while processing your request. Please try again or contact support.",
            "error_type": type(exc).__name__
        }
    )

@app.get("/")
def root():
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "online",
        "tagline": "From Documents to Verified Student Data."
    }

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "development_mode": settings.DEVELOPMENT_MODE,
        "storage_provider": settings.STORAGE_PROVIDER,
        "sms_configured": bool(settings.SMS_PROVIDER),
    }
