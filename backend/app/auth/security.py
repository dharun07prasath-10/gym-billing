import os
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import AdminUser, Coach, UserPermission

JWT_SECRET = os.getenv("JWT_SECRET", "battle-fitness-super-secure-key-2026-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 # 24 hours

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def hash_password(password: str) -> str:
    """Secure password hashing using PBKDF2 HMAC-SHA256 with salt."""
    salt = secrets.token_hex(16)
    pw_hash = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000).hex()
    return f"{salt}${pw_hash}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against salt$hash."""
    try:
        if "$" not in hashed_password:
            return False
        salt, pw_hash = hashed_password.split("$", 1)
        check_hash = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), 100000).hex()
        return hmac.compare_digest(pw_hash, check_hash)
    except Exception:
        return False

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Dict[str, Any]:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials or session expired.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        user_type: str = payload.get("user_type") # "admin" or "coach"
        session_version: Optional[int] = payload.get("session_version")
        if username is None or user_type is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    if user_type == "admin":
        admin = db.query(AdminUser).filter(AdminUser.username == username).first()
        if not admin or not admin.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin account is inactive or disabled.")
        return {
            "id": admin.id,
            "username": admin.username,
            "full_name": admin.full_name,
            "role": admin.role,
            "access_level": admin.access_level,
            "user_type": "admin",
            "must_change_password": admin.must_change_password,
            "permissions": ["*"] # Full access
        }

    elif user_type == "coach":
        coach = db.query(Coach).filter(Coach.username == username).first()
        if not coach:
            raise credentials_exception
        if coach.is_blocked:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Coach account has been blocked. Access revoked.")
        if not coach.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Coach account is deactivated.")
        if session_version is not None and coach.session_version != session_version:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session has been revoked. Please log in again.")

        perms = db.query(UserPermission).filter(
            UserPermission.coach_id == coach.id,
            UserPermission.is_allowed == True
        ).all()
        perm_keys = [p.permission_key for p in perms]

        return {
            "id": coach.id,
            "coach_id": coach.coach_id,
            "username": coach.username,
            "full_name": coach.full_name,
            "role": "Coach",
            "user_type": "coach",
            "must_change_password": coach.must_change_password,
            "permissions": perm_keys
        }

    raise credentials_exception

def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access required.")
    return current_user

def require_permission(perm_key: str):
    def dependency(current_user: dict = Depends(get_current_user)):
        if current_user.get("user_type") == "admin":
            return current_user
        perms = current_user.get("permissions", [])
        if perm_key not in perms:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"Permission denied: missing '{perm_key}'")
        return current_user
    return dependency

