from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.document import Document
from app.services.storage_service import storage_service

router = APIRouter(prefix="/documents", tags=["Documents"])

@router.get("/{id}/file")
def get_document_file(
    id: str,
    token: str = Query(...),
    db: Session = Depends(get_db)
):
    if not storage_service.verify_signed_url_token(id, token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired document signed URL token."
        )

    doc = db.query(Document).filter(Document.id == id, Document.deleted_at == None).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file not found.")

    file_bytes = storage_service.read_file_bytes(doc.storage_path)
    return Response(
        content=file_bytes,
        media_type=doc.mime_type,
        headers={"Content-Disposition": f'inline; filename="{doc.original_filename}"'}
    )
