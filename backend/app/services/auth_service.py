import random
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.otp import PhoneOTP
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.batch import Batch
from app.core.security import hash_otp, create_access_token, verify_password, hash_password
from app.core.config import settings

def request_otp_service(db: Session, phone_number: str):
    clean_phone = phone_number.strip().replace(" ", "")
    
    recent = db.query(PhoneOTP).filter(
        PhoneOTP.phone_number == clean_phone,
        PhoneOTP.created_at >= datetime.now(timezone.utc) - timedelta(seconds=30)
    ).first()
    
    if recent:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="OTP request rate limit exceeded. Please wait 30 seconds."
        )
    
    db.query(PhoneOTP).filter(
        PhoneOTP.phone_number == clean_phone,
        PhoneOTP.is_used == False
    ).update({"is_used": True})
    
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
    
    if datetime.now(timezone.utc) > otp_record.expires_at.replace(tzinfo=timezone.utc):
        otp_record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request a new OTP."
        )
        
    if otp_record.attempts >= settings.OTP_MAX_ATTEMPTS:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum OTP verification attempts exceeded. Request a new OTP."
        )
        
    input_hash = hash_otp(raw_otp)
    if input_hash != otp_record.otp_hash:
        otp_record.attempts += 1
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid OTP. {settings.OTP_MAX_ATTEMPTS - otp_record.attempts} attempts remaining."
        )
        
    otp_record.is_used = True
    db.commit()
    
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

def teacher_register_service(db: Session, name: str, email: str, phone: str, password: str):
    clean_email = email.strip().lower()
    existing = db.query(Teacher).filter(Teacher.email == clean_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Teacher account with this email already exists."
        )

    teacher = Teacher(
        name=name.strip(),
        email=clean_email,
        phone=phone.strip() if phone else None,
        password_hash=hash_password(password)
    )
    db.add(teacher)
    db.commit()
    db.refresh(teacher)

    # Create default batch for new teacher
    default_batch = Batch(
        teacher_id=teacher.id,
        name="B.Tech CSE 2026",
        academic_year="2026"
    )
    db.add(default_batch)
    db.commit()

    token = create_access_token({"sub": teacher.id, "role": "teacher", "name": teacher.name})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": "teacher",
        "user_id": teacher.id,
        "name": teacher.name
    }
