import random
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.otp import PhoneOTP
from app.models.student import Student
from app.models.teacher import Teacher
from app.core.security import hash_otp, create_access_token, verify_password
from app.core.config import settings

def request_otp_service(db: Session, phone_number: str):
    # Standardize phone number format
    clean_phone = phone_number.strip().replace(" ", "")
    
    # Check rate limit (max 1 request per 30 seconds)
    recent = db.query(PhoneOTP).filter(
        PhoneOTP.phone_number == clean_phone,
        PhoneOTP.created_at >= datetime.now(timezone.utc) - timedelta(seconds=30)
    ).first()
    
    if recent:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="OTP request rate limit exceeded. Please wait 30 seconds."
        )
    
    # Invalidate previous active OTPs for this phone number
    db.query(PhoneOTP).filter(
        PhoneOTP.phone_number == clean_phone,
        PhoneOTP.is_used == False
    ).update({"is_used": True})
    
    # Generate 6-digit OTP
    raw_otp = f"{random.randint(100000, 999999)}"
    otp_hash = hash_otp(raw_otp)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)
    
    otp_record = PhoneOTP(
        phone_number=clean_phone,
        otp_hash=otp_hash,
        expires_at=expires_at,
        attempts=0,
        is_used=False
    )
    db.add(otp_record)
    db.commit()
    
    # Generic response for privacy/security
    dev_otp = raw_otp if settings.DEVELOPMENT_MODE else None
    return {
        "message": "If this number is registered, an OTP has been sent.",
        "phone_number": clean_phone,
        "dev_otp": dev_otp
    }

def verify_otp_service(db: Session, phone_number: str, raw_otp: str):
    clean_phone = phone_number.strip().replace(" ", "")
    otp_record = db.query(PhoneOTP).filter(
        PhoneOTP.phone_number == clean_phone,
        PhoneOTP.is_used == False
    ).order_by(PhoneOTP.created_at.desc()).first()
    
    if not otp_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP."
        )
    
    # Check expiry
    if datetime.now(timezone.utc) > otp_record.expires_at.replace(tzinfo=timezone.utc):
        otp_record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request a new OTP."
        )
        
    # Check attempt limit
    if otp_record.attempts >= settings.OTP_MAX_ATTEMPTS:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum OTP verification attempts exceeded. Request a new OTP."
        )
        
    # Verify hash
    input_hash = hash_otp(raw_otp)
    if input_hash != otp_record.otp_hash:
        otp_record.attempts += 1
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid OTP. {settings.OTP_MAX_ATTEMPTS - otp_record.attempts} attempts remaining."
        )
        
    # Mark OTP as used
    otp_record.is_used = True
    db.commit()
    
    # Find student
    student = db.query(Student).filter(
        Student.phone_number == clean_phone,
        Student.deleted_at == None
    ).first()
    
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Phone number not registered to any active student."
        )
        
    token = create_access_token({"sub": student.id, "role": "student", "name": student.name})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": "student",
        "user_id": student.id,
        "name": student.name
    }

def teacher_login_service(db: Session, email: str, password: str):
    teacher = db.query(Teacher).filter(Teacher.email == email.strip().lower()).first()
    if not teacher or not verify_password(password, teacher.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )
        
    token = create_access_token({"sub": teacher.id, "role": "teacher", "name": teacher.name})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": "teacher",
        "user_id": teacher.id,
        "name": teacher.name
    }
