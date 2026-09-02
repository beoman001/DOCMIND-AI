from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.auth import OTPRequest, OTPResponse, OTPVerify, TeacherLogin, TeacherRegister, TokenResponse
from app.services.auth_service import request_otp_service, verify_otp_service, teacher_login_service, teacher_register_service

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/request-otp", response_model=OTPResponse)
def request_otp(payload: OTPRequest, db: Session = Depends(get_db)):
    return request_otp_service(db, payload.phone_number)

@router.post("/verify-otp", response_model=TokenResponse)
def verify_otp(payload: OTPVerify, db: Session = Depends(get_db)):
    return verify_otp_service(db, payload.phone_number, payload.otp)

@router.post("/teacher/login", response_model=TokenResponse)
def teacher_login(payload: TeacherLogin, db: Session = Depends(get_db)):
    return teacher_login_service(db, payload.email, payload.password)

@router.post("/teacher/register", response_model=TokenResponse)
def teacher_register(payload: TeacherRegister, db: Session = Depends(get_db)):
    return teacher_register_service(db, payload.name, payload.email, payload.phone or "", payload.password)
