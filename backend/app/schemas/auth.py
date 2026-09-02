from pydantic import BaseModel, Field
from typing import Optional

class OTPRequest(BaseModel):
    phone_number: str = Field(..., example="+919876543210")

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

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: str
    name: str
