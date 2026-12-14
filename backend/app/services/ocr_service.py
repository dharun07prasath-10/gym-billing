import re
import os
from typing import Dict, Any, Optional
from datetime import datetime, date
from sqlalchemy.orm import Session
from backend.app.models.models import Invoice

def parse_bill_content(raw_text: str, filename: str, db: Session) -> Dict[str, Any]:
    """
    Parses OCR raw text or file metadata into structured editable fields,
    and checks for duplicate invoice numbers.
    """
    text = raw_text.strip()

    # Search for invoice number patterns
    inv_match = re.search(r"(?:inv(?:oice)?[\s#:\-\.]*)([A-Za-z0-9\-_/]{3,20})", text, re.I)
    detected_inv_number = inv_match.group(1).strip() if inv_match else None

    # Search for date
    date_match = re.search(r"\b(\d{1,2}[-/\.]\d{1,2}[-/\.]\d{2,4})\b", text)
    detected_date_str = date_match.group(1) if date_match else datetime.utcnow().strftime("%Y-%m-%d")

    # Search for phone
    phone_match = re.search(r"\b([6-9]\d{9})\b", text)
    detected_phone = phone_match.group(1) if phone_match else None

    # Search for amounts (Total, Subtotal, Paid)
    amounts = [float(x) for x in re.findall(r"(?:₹|rs\.?|total|amount|inr)?\s*(\d+(?:\.\d{2})?)", text, re.I)]
    
    total_amount = 0.0
    if amounts:
        total_amount = max(amounts)

    # Duplicate check
    is_duplicate = False
    duplicate_warning = None
    if detected_inv_number:
        existing = db.query(Invoice).filter(Invoice.invoice_number.ilike(detected_inv_number)).first()
        if existing:
            is_duplicate = True
            duplicate_warning = f"Warning: Invoice '{detected_inv_number}' already exists in database (Date: {existing.invoice_date}, Total: ₹{existing.total_payable})."

    return {
        "filename": filename,
        "raw_text_preview": text[:300] if text else "Bill file uploaded.",
        "detected_invoice_number": detected_inv_number or "",
        "detected_date": detected_date_str,
        "detected_phone": detected_phone or "",
        "detected_amount": total_amount,
        "is_duplicate": is_duplicate,
        "duplicate_warning": duplicate_warning,
        "extracted_fields": {
            "description": "Scanned Gym Bill",
            "subtotal": total_amount,
            "discount": 0.0,
            "tax_amount": 0.0,
            "total_payable": total_amount,
            "amount_received": total_amount,
            "outstanding_balance": 0.0,
            "payment_method": "Cash"
        }
    }

