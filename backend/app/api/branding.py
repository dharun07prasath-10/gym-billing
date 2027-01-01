import os
import shutil
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import AppSetting, BackgroundImage, AuditLog
from backend.app.schemas.schemas import LogoSettingUpdate, BackgroundImageUpdate
from backend.app.auth.security import require_admin, get_current_user

router = APIRouter(prefix="/api/settings/branding", tags=["Branding & Assets"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

def get_setting_val(db: Session, key: str, default: str = "") -> str:
    setting = db.query(AppSetting).filter(AppSetting.key == key).first()
    return setting.value if setting else default

def set_setting_val(db: Session, key: str, value: str, description: str = "", username: str = "System"):
    setting = db.query(AppSetting).filter(AppSetting.key == key).first()
    if not setting:
        setting = AppSetting(key=key, value=value, description=description, updated_by=username)
        db.add(setting)
    else:
        setting.value = value
        setting.description = description
        setting.updated_by = username
        setting.updated_at = datetime.utcnow()
    db.commit()

@router.get("")
def get_branding_settings(db: Session = Depends(get_db)):
    logo_url = get_setting_val(db, "brand_logo_url", "")
    logo_size = int(get_setting_val(db, "brand_logo_size", "48") or "48")
    logo_light = get_setting_val(db, "brand_logo_light_url", "")
    logo_dark = get_setting_val(db, "brand_logo_dark_url", "")

    bg_web = db.query(BackgroundImage).filter(BackgroundImage.target_screen == "website").first()
    bg_bill = db.query(BackgroundImage).filter(BackgroundImage.target_screen == "billing").first()

    return {
        "brand_name": "BATTLE FITNESS",
        "brand_tagline": "AI-Powered Gym Management & Billing",
        "location": "Kilvelur, Tamil Nadu, India",
        "logo": {
            "url": logo_url,
            "size": logo_size,
            "light_variant_url": logo_light,
            "dark_variant_url": logo_dark,
            "has_custom_logo": bool(logo_url)
        },
        "website_background": {
            "url": bg_web.image_url if bg_web and bg_web.is_active else "",
            "position": bg_web.position if bg_web else "center center",
            "overlay_opacity": bg_web.overlay_opacity if bg_web else 0.7,
            "is_active": bg_web.is_active if bg_web else False
        },
        "billing_background": {
            "url": bg_bill.image_url if bg_bill and bg_bill.is_active else "",
            "position": bg_bill.position if bg_bill else "center center",
            "overlay_opacity": bg_bill.overlay_opacity if bg_bill else 0.85,
            "is_active": bg_bill.is_active if bg_bill else False
        }
    }

@router.post("/logo")
def update_logo_config(
    data: LogoSettingUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    set_setting_val(db, "brand_logo_url", data.logo_url, "Official Battle Fitness Logo URL", current_user["username"])
    if data.size:
        set_setting_val(db, "brand_logo_size", str(data.size), "Official Logo Size in px", current_user["username"])
    if data.light_mode_url is not None:
        set_setting_val(db, "brand_logo_light_url", data.light_mode_url, "Light Variant Logo", current_user["username"])
    if data.dark_mode_url is not None:
        set_setting_val(db, "brand_logo_dark_url", data.dark_mode_url, "Dark Variant Logo", current_user["username"])

    db.add(AuditLog(
        username=current_user["username"],
        action="UPDATE_LOGO",
        entity_type="AppSetting",
        entity_id="brand_logo_url",
        details="Updated centralized official logo settings."
    ))
    db.commit()

    return {"message": "Official BATTLE FITNESS logo updated successfully across all application screens."}

@router.post("/logo/upload")
async def upload_logo_file(
    file: UploadFile = File(...),
    size: int = Form(48),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".png", ".jpg", ".jpeg", ".svg", ".webp"]:
        raise HTTPException(status_code=400, detail="Invalid image file format. Allowed: PNG, JPG, JPEG, SVG, WEBP.")

    save_filename = f"battle_fitness_logo_{int(datetime.utcnow().timestamp())}{ext}"
    file_path = os.path.join(UPLOAD_DIR, save_filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    relative_url = f"/uploads/{save_filename}"
    set_setting_val(db, "brand_logo_url", relative_url, "Official Battle Fitness Logo URL", current_user["username"])
    set_setting_val(db, "brand_logo_size", str(size), "Official Logo Size", current_user["username"])

    db.add(AuditLog(
        username=current_user["username"],
        action="UPLOAD_LOGO",
        entity_type="File",
        entity_id=save_filename,
        details="Uploaded new official BATTLE FITNESS logo."
    ))
    db.commit()

    return {
        "message": "Logo uploaded successfully and applied to all 18 application locations.",
        "logo_url": relative_url,
        "size": size
    }

@router.delete("/logo")
def remove_logo(db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    set_setting_val(db, "brand_logo_url", "", "Official Battle Fitness Logo URL", current_user["username"])
    db.add(AuditLog(
        username=current_user["username"],
        action="REMOVE_LOGO",
        entity_type="AppSetting",
        entity_id="brand_logo_url",
        details="Removed custom logo; reverted to BATTLE FITNESS text placeholder."
    ))
    db.commit()
    return {"message": "Logo removed. System reverted to clean BATTLE FITNESS text placeholder."}

@router.post("/background")
def update_background(
    data: BackgroundImageUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    target = data.target_screen.lower()
    if target not in ["website", "billing"]:
        raise HTTPException(status_code=400, detail="target_screen must be 'website' or 'billing'.")

    bg = db.query(BackgroundImage).filter(BackgroundImage.target_screen == target).first()
    if not bg:
        bg = BackgroundImage(
            target_screen=target,
            image_url=data.image_url,
            position=data.position or "center center",
            overlay_opacity=data.overlay_opacity if data.overlay_opacity is not None else 0.7,
            is_active=True
        )
        db.add(bg)
    else:
        bg.image_url = data.image_url
        bg.position = data.position or bg.position
        if data.overlay_opacity is not None:
            bg.overlay_opacity = data.overlay_opacity
        bg.is_active = True
        bg.updated_at = datetime.utcnow()

    db.add(AuditLog(
        username=current_user["username"],
        action=f"UPDATE_{target.upper()}_BACKGROUND",
        entity_type="BackgroundImage",
        entity_id=target,
        details=f"Updated {target} background image settings."
    ))
    db.commit()

    return {"message": f"{target.capitalize()} background image updated successfully."}

@router.post("/background/upload")
async def upload_background_file(
    target_screen: str = Form(...),
    file: UploadFile = File(...),
    position: str = Form("center center"),
    overlay_opacity: float = Form(0.7),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    target = target_screen.lower()
    if target not in ["website", "billing"]:
        raise HTTPException(status_code=400, detail="target_screen must be 'website' or 'billing'.")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".png", ".jpg", ".jpeg", ".webp"]:
        raise HTTPException(status_code=400, detail="Invalid image file format.")

    save_filename = f"{target}_bg_{int(datetime.utcnow().timestamp())}{ext}"
    file_path = os.path.join(UPLOAD_DIR, save_filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    relative_url = f"/uploads/{save_filename}"
    bg = db.query(BackgroundImage).filter(BackgroundImage.target_screen == target).first()
    if not bg:
        bg = BackgroundImage(
            target_screen=target,
            image_url=relative_url,
            position=position,
            overlay_opacity=overlay_opacity,
            is_active=True
        )
        db.add(bg)
    else:
        bg.image_url = relative_url
        bg.position = position
        bg.overlay_opacity = overlay_opacity
        bg.is_active = True
        bg.updated_at = datetime.utcnow()

    db.add(AuditLog(
        username=current_user["username"],
        action=f"UPLOAD_{target.upper()}_BACKGROUND",
        entity_type="BackgroundImage",
        entity_id=target,
        details=f"Uploaded new background image for {target} screen."
    ))
    db.commit()

    return {
        "message": f"{target.capitalize()} background image uploaded successfully.",
        "image_url": relative_url,
        "position": position,
        "overlay_opacity": overlay_opacity
    }

@router.delete("/background/{target_screen}")
def remove_background(target_screen: str, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    target = target_screen.lower()
    bg = db.query(BackgroundImage).filter(BackgroundImage.target_screen == target).first()
    if bg:
        bg.is_active = False
        bg.image_url = ""
        bg.updated_at = datetime.utcnow()
        db.add(bg)
        db.commit()

    return {"message": f"{target.capitalize()} background image removed."}



@router.get("/notification-number")
def get_notification_number(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    setting = db.query(AppSetting).filter(AppSetting.setting_key == "notification_sender_number").first()
    configured_api = bool(os.getenv("WHATSAPP_API_TOKEN") and os.getenv("WHATSAPP_PHONE_NUMBER_ID"))
    return {
        "notification_number": setting.setting_value if setting else "",
        "provider_configured": configured_api,
    }


@router.put("/notification-number")
def update_notification_number(
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    number = (payload.get("notification_number") or "").strip()
    if not number:
        raise HTTPException(status_code=400, detail="Notification number is required")

    setting = db.query(AppSetting).filter(AppSetting.setting_key == "notification_sender_number").first()
    if setting:
        setting.setting_value = number
        setting.updated_by = current_user["username"]
    else:
        setting = AppSetting(
            setting_key="notification_sender_number",
            setting_value=number,
            updated_by=current_user["username"],
        )
        db.add(setting)
    db.commit()
    return {"message": "Notification number updated", "notification_number": number}
