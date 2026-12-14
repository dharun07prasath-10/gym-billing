import secrets
import string
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import Coach, UserPermission, AuditLog
from backend.app.schemas.schemas import CoachCreate, CoachUpdate, CoachResponse
from backend.app.auth.security import require_admin, hash_password

router = APIRouter(prefix="/api/coaches", tags=["Coach Management"])

DEFAULT_PERMISSIONS = [
    "can_register_member",
    "can_create_invoice",
    "can_record_payment",
    "can_view_reports",
    "can_use_ai"
]

def generate_random_password(length: int = 10) -> str:
    alphabet = string.ascii_letters + string.digits + "@#$"
    return "".join(secrets.choice(alphabet) for _ in range(length))

def generate_coach_id(db: Session) -> str:
    count = db.query(Coach).count() + 1
    coach_id = f"COACH-{str(count).zfill(3)}"
    while db.query(Coach).filter(Coach.coach_id == coach_id).first():
        count += 1
        coach_id = f"COACH-{str(count).zfill(3)}"
    return coach_id

@router.get("", response_model=List[CoachResponse])
def list_coaches(db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    coaches = db.query(Coach).order_by(Coach.id.asc()).all()
    results = []
    for c in coaches:
        perms = db.query(UserPermission).filter(
            UserPermission.coach_id == c.id,
            UserPermission.is_allowed == True
        ).all()
        perm_keys = [p.permission_key for p in perms]
        
        results.append(CoachResponse(
            id=c.id,
            coach_id=c.coach_id,
            full_name=c.full_name,
            username=c.username,
            phone=c.phone,
            email=c.email,
            specialization=c.specialization,
            is_blocked=c.is_blocked,
            is_active=c.is_active,
            must_change_password=c.must_change_password,
            temporary_password_note=c.temporary_password_note,
            last_login=c.last_login,
            created_at=c.created_at,
            permissions=perm_keys
        ))
    return results

@router.post("", response_model=CoachResponse)
def create_coach(coach_in: CoachCreate, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    # Check duplicate username
    clean_username = coach_in.username.strip().lower()
    if db.query(Coach).filter(Coach.username == clean_username).first():
        raise HTTPException(status_code=400, detail=f"Username '{clean_username}' is already taken.")

    coach_id = generate_coach_id(db)
    temp_password = generate_random_password(10)
    hashed = hash_password(temp_password)

    coach = Coach(
        coach_id=coach_id,
        full_name=coach_in.full_name.strip(),
        username=clean_username,
        hashed_password=hashed,
        phone=coach_in.phone,
        email=coach_in.email,
        specialization=coach_in.specialization or "Fitness Trainer",
        is_blocked=False,
        is_active=True,
        must_change_password=True,
        temporary_password_note=temp_password, # Stored temporarily for initial admin display
        session_version=1
    )
    db.add(coach)
    db.commit()
    db.refresh(coach)

    # Assign permissions
    perm_keys = coach_in.permissions if coach_in.permissions is not None else DEFAULT_PERMISSIONS
    for key in DEFAULT_PERMISSIONS:
        is_allowed = key in perm_keys
        perm = UserPermission(coach_id=coach.id, permission_key=key, is_allowed=is_allowed)
        db.add(perm)

    # Audit log
    audit = AuditLog(
        username=current_user["username"],
        action="ADD_COACH",
        entity_type="Coach",
        entity_id=coach.coach_id,
        details=f"Created coach {coach.full_name} ({coach.coach_id}) with username {coach.username}"
    )
    db.add(audit)
    db.commit()

    return CoachResponse(
        id=coach.id,
        coach_id=coach.coach_id,
        full_name=coach.full_name,
        username=coach.username,
        phone=coach.phone,
        email=coach.email,
        specialization=coach.specialization,
        is_blocked=coach.is_blocked,
        is_active=coach.is_active,
        must_change_password=coach.must_change_password,
        temporary_password_note=temp_password,
        last_login=coach.last_login,
        created_at=coach.created_at,
        permissions=perm_keys
    )

@router.put("/{coach_id_num}", response_model=CoachResponse)
def update_coach(coach_id_num: int, coach_in: CoachUpdate, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    coach = db.query(Coach).filter(Coach.id == coach_id_num).first()
    if not coach:
        raise HTTPException(status_code=404, detail="Coach not found.")

    if coach_in.full_name is not None:
        coach.full_name = coach_in.full_name.strip()
    if coach_in.phone is not None:
        coach.phone = coach_in.phone
    if coach_in.email is not None:
        coach.email = coach_in.email
    if coach_in.specialization is not None:
        coach.specialization = coach_in.specialization

    # Update permissions if supplied
    if coach_in.permissions is not None:
        for key in DEFAULT_PERMISSIONS:
            perm = db.query(UserPermission).filter(
                UserPermission.coach_id == coach.id,
                UserPermission.permission_key == key
            ).first()
            should_allow = key in coach_in.permissions
            if perm:
                perm.is_allowed = should_allow
            else:
                db.add(UserPermission(coach_id=coach.id, permission_key=key, is_allowed=should_allow))

    coach.updated_at = datetime.utcnow()
    db.add(coach)

    audit = AuditLog(
        username=current_user["username"],
        action="UPDATE_COACH",
        entity_type="Coach",
        entity_id=coach.coach_id,
        details=f"Updated coach details for {coach.coach_id}"
    )
    db.add(audit)
    db.commit()
    db.refresh(coach)

    perms = db.query(UserPermission).filter(
        UserPermission.coach_id == coach.id,
        UserPermission.is_allowed == True
    ).all()
    perm_keys = [p.permission_key for p in perms]

    return CoachResponse(
        id=coach.id,
        coach_id=coach.coach_id,
        full_name=coach.full_name,
        username=coach.username,
        phone=coach.phone,
        email=coach.email,
        specialization=coach.specialization,
        is_blocked=coach.is_blocked,
        is_active=coach.is_active,
        must_change_password=coach.must_change_password,
        temporary_password_note=coach.temporary_password_note,
        last_login=coach.last_login,
        created_at=coach.created_at,
        permissions=perm_keys
    )

@router.post("/{coach_id_num}/reset-password")
def reset_coach_password(coach_id_num: int, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    coach = db.query(Coach).filter(Coach.id == coach_id_num).first()
    if not coach:
        raise HTTPException(status_code=404, detail="Coach not found.")

    temp_password = generate_random_password(10)
    coach.hashed_password = hash_password(temp_password)
    coach.must_change_password = True
    coach.temporary_password_note = temp_password
    coach.session_version += 1 # Invalidate existing sessions
    coach.updated_at = datetime.utcnow()

    db.add(coach)
    db.add(AuditLog(
        username=current_user["username"],
        action="RESET_COACH_PASSWORD",
        entity_type="Coach",
        entity_id=coach.coach_id,
        details=f"Generated new temporary password for {coach.coach_id}"
    ))
    db.commit()

    return {
        "message": "Temporary password generated successfully.",
        "coach_id": coach.coach_id,
        "username": coach.username,
        "temporary_password": temp_password
    }

@router.post("/{coach_id_num}/block")
def block_coach(coach_id_num: int, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    coach = db.query(Coach).filter(Coach.id == coach_id_num).first()
    if not coach:
        raise HTTPException(status_code=404, detail="Coach not found.")

    coach.is_blocked = True
    coach.session_version += 1 # Immediately revokes active tokens!
    coach.updated_at = datetime.utcnow()
    db.add(coach)

    db.add(AuditLog(
        username=current_user["username"],
        action="BLOCK_COACH",
        entity_type="Coach",
        entity_id=coach.coach_id,
        details=f"Blocked coach account {coach.coach_id}. Active sessions revoked."
    ))
    db.commit()

    return {"message": f"Coach {coach.coach_id} has been blocked and active sessions revoked.", "is_blocked": True}

@router.post("/{coach_id_num}/unblock")
def unblock_coach(coach_id_num: int, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    coach = db.query(Coach).filter(Coach.id == coach_id_num).first()
    if not coach:
        raise HTTPException(status_code=404, detail="Coach not found.")

    coach.is_blocked = False
    coach.updated_at = datetime.utcnow()
    db.add(coach)

    db.add(AuditLog(
        username=current_user["username"],
        action="UNBLOCK_COACH",
        entity_type="Coach",
        entity_id=coach.coach_id,
        details=f"Unblocked coach account {coach.coach_id}"
    ))
    db.commit()

    return {"message": f"Coach {coach.coach_id} has been unblocked.", "is_blocked": False}

@router.post("/{coach_id_num}/deactivate")
def deactivate_coach(coach_id_num: int, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    coach = db.query(Coach).filter(Coach.id == coach_id_num).first()
    if not coach:
        raise HTTPException(status_code=404, detail="Coach not found.")

    coach.is_active = False
    coach.session_version += 1
    coach.updated_at = datetime.utcnow()
    db.add(coach)

    db.add(AuditLog(
        username=current_user["username"],
        action="DEACTIVATE_COACH",
        entity_type="Coach",
        entity_id=coach.coach_id,
        details=f"Deactivated coach {coach.coach_id}"
    ))
    db.commit()

    return {"message": f"Coach {coach.coach_id} deactivated.", "is_active": False}

@router.post("/{coach_id_num}/activate")
def activate_coach(coach_id_num: int, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    coach = db.query(Coach).filter(Coach.id == coach_id_num).first()
    if not coach:
        raise HTTPException(status_code=404, detail="Coach not found.")

    coach.is_active = True
    coach.updated_at = datetime.utcnow()
    db.add(coach)

    db.add(AuditLog(
        username=current_user["username"],
        action="ACTIVATE_COACH",
        entity_type="Coach",
        entity_id=coach.coach_id,
        details=f"Activated coach {coach.coach_id}"
    ))
    db.commit()

    return {"message": f"Coach {coach.coach_id} activated.", "is_active": True}

