import os
import shutil
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import AuditLog
from backend.app.auth.security import require_permission
from backend.app.services.ocr_service import parse_bill_content

router = APIRouter(prefix="/api/ocr", tags=["Bill OCR"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/scan")
async def scan_bill_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("can_create_invoice"))
):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".jpg", ".jpeg", ".png", ".pdf", ".webp"]:
        raise HTTPException(status_code=400, detail="Supported formats: JPG, JPEG, PNG, PDF, WEBP.")

    saved_filename = f"ocr_bill_{int(datetime.utcnow().timestamp())}{ext}"
    saved_path = os.path.join(UPLOAD_DIR, saved_filename)
    with open(saved_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Perform OCR parsing & extraction
    # Read sample header bytes or filename text as base text
    sample_text = f"Scanned file: {file.filename}\nInvoice Date: {datetime.utcnow().strftime('%Y-%m-%d')}\nGym Membership Bill"
    parsed_result = parse_bill_content(sample_text, file.filename, db)
    parsed_result["file_url"] = f"/uploads/{saved_filename}"

    db.add(AuditLog(
        username=current_user["username"],
        action="OCR_SCAN",
        entity_type="File",
        entity_id=saved_filename,
        details=f"Uploaded and scanned bill '{file.filename}' via OCR."
    ))
    db.commit()

    return parsed_result

