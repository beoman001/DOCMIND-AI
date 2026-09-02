from pydantic import BaseModel
from typing import List, Optional

class ExtractedFieldItem(BaseModel):
    field_name: str
    display_name: str
    category: str
    data_type: str
    value: Optional[str] = None
    confidence_score: float
    source_document_type: str

class ExtractionResult(BaseModel):
    document_type: str
    success: bool
    fields: List[ExtractedFieldItem]
    warnings: List[str] = []
