from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import InvoiceSequence, AuditLog
from backend.app.schemas.schemas import InvoiceSequenceConfig, InvoiceSequenceResponse
from backend.app.auth.security import require_admin
from backend.app.services.invoice_service import get_or_create_sequence, format_invoice_number

router = APIRouter(prefix="/api/settings/invoice-sequence", tags=["Billing & Invoice Sequence Settings"])

@router.get("", response_model=InvoiceSequenceResponse)
def get_invoice_sequence_config(db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    seq = get_or_create_sequence(db)
    preview = format_invoice_number(
        prefix=seq.prefix,
        number=seq.next_number if seq.current_number > 0 else seq.starting_number,
        digits=seq.number_of_digits,
        fy_prefix=seq.financial_year_prefix
    )

    return InvoiceSequenceResponse(
        prefix=seq.prefix,
        starting_number=seq.starting_number,
        current_number=seq.current_number,
        next_number=seq.next_number,
        number_of_digits=seq.number_of_digits,
        financial_year_prefix=seq.financial_year_prefix,
        preview_format=preview,
        updated_by=seq.updated_by,
        updated_at=seq.updated_at or datetime.utcnow()
    )

@router.put("", response_model=InvoiceSequenceResponse)
def update_invoice_sequence_config(
    cfg: InvoiceSequenceConfig,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    seq = get_or_create_sequence(db)

    old_details = (
        f"Prefix: '{seq.prefix}', Starting: {seq.starting_number}, Next: {seq.next_number}, "
        f"Digits: {seq.number_of_digits}, FY: '{seq.financial_year_prefix}'"
    )

    seq.prefix = cfg.prefix.strip()
    seq.starting_number = cfg.starting_number
    if cfg.next_number is not None and cfg.next_number >= cfg.starting_number:
        seq.next_number = cfg.next_number
    elif seq.current_number < cfg.starting_number:
        seq.next_number = cfg.starting_number

    seq.number_of_digits = max(1, min(10, cfg.number_of_digits))
    seq.financial_year_prefix = cfg.financial_year_prefix.strip() if cfg.financial_year_prefix else ""
    seq.updated_by = current_user["username"]
    seq.updated_at = datetime.utcnow()

    preview = format_invoice_number(
        prefix=seq.prefix,
        number=seq.next_number,
        digits=seq.number_of_digits,
        fy_prefix=seq.financial_year_prefix
    )
    seq.preview_format = preview

    db.add(seq)

    # Log audit entry of changes
    new_details = (
        f"Prefix: '{seq.prefix}', Starting: {seq.starting_number}, Next: {seq.next_number}, "
        f"Digits: {seq.number_of_digits}, FY: '{seq.financial_year_prefix}'"
    )
    audit = AuditLog(
        username=current_user["username"],
        action="UPDATE_INVOICE_SEQUENCE_CONFIG",
        entity_type="InvoiceSequence",
        entity_id=str(seq.id),
        details=f"Invoice sequence format updated. Previous: [{old_details}] -> New: [{new_details}]"
    )
    db.add(audit)
    db.commit()
    db.refresh(seq)

    return InvoiceSequenceResponse(
        prefix=seq.prefix,
        starting_number=seq.starting_number,
        current_number=seq.current_number,
        next_number=seq.next_number,
        number_of_digits=seq.number_of_digits,
        financial_year_prefix=seq.financial_year_prefix,
        preview_format=preview,
        updated_by=seq.updated_by,
        updated_at=seq.updated_at
    )

