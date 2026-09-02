from pydantic import BaseModel, Field
from typing import Optional

class OTPRequest(BaseModel):
    phone_number: str = Field(..., json_schema_extra={"example": "+919876543210"})

class OTPResponse(BaseModel):
    message: str
    phone_number: str
    dev_otp: Optional[str] = None # Development preview only

class OTPVerify(BaseModel):
    phone_number: str
    otp: str = Field(..., min_length=6, max_length=6)

class TeacherLogin(BaseModel):
    email: str
    password: str

class TeacherRegister(BaseModel):
    name: str = Field(..., json_schema_extra={"example": "Prof. Alan Turing"})
    email: str = Field(..., json_schema_extra={"example": "turing@docmind.edu"})
    phone: Optional[str] = Field(None, json_schema_extra={"example": "+919876543210"})
    password: str = Field(..., min_length=6)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: str
    name: str
