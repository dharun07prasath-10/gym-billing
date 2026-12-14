import secrets
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import AdminUser, Coach, UserPermission, AuditLog
from backend.app.schemas.schemas import LoginRequest, TokenResponse, ChangePasswordRequest, ResetPasswordRequest
from backend.app.auth.security import verify_password, hash_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    # 1. Check permanent admin users (Owner: battle.owner, System Admin: battle.creator)
    admin = db.query(AdminUser).filter(AdminUser.username == req.username).first()
    if admin:
        if not admin.is_active:
            raise HTTPException(status_code=403, detail="Admin account is disabled.")
        if not verify_password(req.password, admin.hashed_password):
            raise HTTPException(status_code=401, detail="Invalid username or password.")

        admin.last_login = datetime.utcnow()
        db.add(admin)
        db.commit()

        token = create_access_token({
            "sub": admin.username,
            "user_type": "admin",
            "role": admin.role
        })

        return TokenResponse(
            access_token=token,
            user_type="admin",
            role=admin.role,
            username=admin.username,
            full_name=admin.full_name,
            must_change_password=admin.must_change_password,
            permissions=["*"]
        )

    # 2. Check coaches
    coach = db.query(Coach).filter(Coach.username == req.username).first()
    if coach:
        if coach.is_blocked:
            raise HTTPException(status_code=403, detail="Your coach account has been blocked by administrator. Access revoked.")
        if not coach.is_active:
            raise HTTPException(status_code=403, detail="Coach account is deactivated.")
        if not verify_password(req.password, coach.hashed_password):
            raise HTTPException(status_code=401, detail="Invalid username or password.")

        coach.last_login = datetime.utcnow()
        db.add(coach)
        db.commit()

        perms = db.query(UserPermission).filter(
            UserPermission.coach_id == coach.id,
            UserPermission.is_allowed == True
        ).all()
        perm_keys = [p.permission_key for p in perms]

        token = create_access_token({
            "sub": coach.username,
            "user_type": "coach",
            "role": "Coach",
            "session_version": coach.session_version
        })

        return TokenResponse(
            access_token=token,
            user_type="coach",
            role="Coach",
            username=coach.username,
            full_name=coach.full_name,
            must_change_password=coach.must_change_password,
            permissions=perm_keys
        )

    raise HTTPException(status_code=401, detail="Invalid username or password.")

@router.get("/me")
def get_profile(current_user: dict = Depends(get_current_user)):
    return current_user

@router.post("/change-password")
def change_password(req: ChangePasswordRequest, current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    if len(req.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")

    if current_user["user_type"] == "admin":
        admin = db.query(AdminUser).filter(AdminUser.id == current_user["id"]).first()
        if not verify_password(req.current_password, admin.hashed_password):
            raise HTTPException(status_code=400, detail="Current password is incorrect.")
        admin.hashed_password = hash_password(req.new_password)
        admin.must_change_password = False
        db.add(admin)
        db.commit()
        return {"message": "Password changed successfully."}

    elif current_user["user_type"] == "coach":
        coach = db.query(Coach).filter(Coach.id == current_user["id"]).first()
        if not verify_password(req.current_password, coach.hashed_password):
            raise HTTPException(status_code=400, detail="Current password is incorrect.")
        coach.hashed_password = hash_password(req.new_password)
        coach.must_change_password = False
        coach.temporary_password_note = None
        db.add(coach)
        db.commit()
        return {"message": "Coach password changed successfully."}

    raise HTTPException(status_code=400, detail="Could not update password.")

