import random
import httpx
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.otp import PhoneOTP
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.batch import Batch
from app.core.security import hash_otp, create_access_token, verify_password, hash_password
from app.core.config import settings

def _normalize_phone(phone_number: str) -> str:
    return phone_number.strip().replace(" ", "").replace("-", "")

def _as_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)

def _send_sms_otp(phone_number: str, raw_otp: str) -> None:
    provider = (settings.SMS_PROVIDER or "").strip().lower()
    if provider == "twilio":
        if not (settings.TWILIO_ACCOUNT_SID and settings.TWILIO_AUTH_TOKEN and settings.TWILIO_FROM_NUMBER):
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Twilio SMS credentials are incomplete on the server."
            )
        url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
        resp = httpx.post(
            url,
            data={
                "To": phone_number,
                "From": settings.TWILIO_FROM_NUMBER,
                "Body": f"Your DocMind AI verification OTP is {raw_otp}. Valid for {settings.OTP_EXPIRE_MINUTES} minutes.",
            },
            auth=(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN),
            timeout=10.0,
        )
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to deliver OTP via Twilio SMS gateway."
            )
        return

    if provider == "msg91":
        if not (settings.MSG91_AUTH_KEY and settings.MSG91_TEMPLATE_ID):
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="MSG91 SMS credentials are incomplete on the server."
            )
        clean_digits = phone_number.lstrip("+")
        resp = httpx.post(
            "https://control.msg91.com/api/v5/otp",
            headers={"authkey": settings.MSG91_AUTH_KEY, "Content-Type": "application/json"},
            json={
                "template_id": settings.MSG91_TEMPLATE_ID,
                "mobile": clean_digits,
                "otp": raw_otp,
            },
            timeout=10.0,
        )
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to deliver OTP via MSG91 SMS gateway."
            )
        return

    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="SMS OTP provider is not configured. Configure TWILIO_* or MSG91_* environment variables."
    )

def request_otp_service(db: Session, phone_number: str):
    clean_phone = _normalize_phone(phone_number)
    if not clean_phone:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Phone number is required.")

    if not settings.DEVELOPMENT_MODE and not (settings.SMS_PROVIDER or "").strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="SMS OTP provider is not configured. Configure TWILIO_* or MSG91_* environment variables."
        )
    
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

    if not settings.DEVELOPMENT_MODE:
        _send_sms_otp(clean_phone, raw_otp)
        return {
            "message": "If this number is registered, an OTP has been sent via SMS.",
            "phone_number": clean_phone,
            "dev_otp": None,
        }

    return {
        "message": "If this number is registered, an OTP has been sent.",
        "phone_number": clean_phone,
        "dev_otp": raw_otp,
    }

def verify_otp_service(db: Session, phone_number: str, raw_otp: str):
    clean_phone = _normalize_phone(phone_number)
    otp_record = db.query(PhoneOTP).filter(
        PhoneOTP.phone_number == clean_phone,
        PhoneOTP.is_used == False
    ).order_by(PhoneOTP.created_at.desc()).first()
    
    if not otp_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP."
        )
    
    if datetime.now(timezone.utc) > _as_utc(otp_record.expires_at):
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
        if otp_record.attempts >= settings.OTP_MAX_ATTEMPTS:
            otp_record.is_used = True
        db.commit()
        remaining = max(0, settings.OTP_MAX_ATTEMPTS - otp_record.attempts)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid OTP. {remaining} attempts remaining."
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
    clean_name = name.strip()
    if not clean_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Teacher name is required."
        )
    clean_email = email.strip().lower()
    existing = db.query(Teacher).filter(Teacher.email == clean_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Teacher account with this email already exists."
        )

    teacher = Teacher(
        name=clean_name,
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
