import urllib.parse
from datetime import datetime
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from backend.app.models.models import Invoice, Member, WhatsAppLog

def generate_whatsapp_invoice_message(invoice: Invoice, member: Member, custom_note: Optional[str] = None) -> str:
    """Generates the official BATTLE FITNESS WhatsApp invoice template."""
    message = (
        f"🏋️ *BATTLE FITNESS — OFFICIAL INVOICE* 🏋️\n"
        f"📍 Kilvelur, Tamil Nadu\n"
        f"━━━━━━━━━━━━━━━━━━━━\n"
        f"👤 *Customer:* {member.full_name}\n"
        f"🆔 *Member ID:* {member.member_id}\n"
        f"📄 *Invoice No:* {invoice.invoice_number}\n"
        f"📅 *Date:* {invoice.invoice_date.strftime('%d-%b-%Y')}\n"
        f"📋 *Plan / Description:* {invoice.description}\n"
        f"━━━━━━━━━━━━━━━━━━━━\n"
        f"💵 *Subtotal:* ₹{invoice.subtotal:.2f}\n"
        f"🏷️ *Discount:* ₹{invoice.discount:.2f}\n"
        f"💰 *Total Payable:* ₹{invoice.total_payable:.2f}\n"
        f"✅ *Amount Paid:* ₹{invoice.amount_received:.2f}\n"
        f"⚠️ *Outstanding Balance:* ₹{invoice.outstanding_balance:.2f}\n"
        f"📌 *Status:* {invoice.payment_status.upper()}\n"
        f"━━━━━━━━━━━━━━━━━━━━\n"
    )
    if custom_note:
        message += f"📝 *Note:* {custom_note}\n\n"
    message += (
        f"Thank you for choosing BATTLE FITNESS!\n"
        f"Stay Strong & Keep Training! 💪"
    )
    return message

def prepare_whatsapp_share_link(phone: str, message: str) -> str:
    # Clean phone: ensure international prefix (e.g. 91 for India if 10 digits)
    clean_digits = "".join(filter(str.isdigit, phone))
    if len(clean_digits) == 10:
        clean_digits = f"91{clean_digits}"
    encoded = urllib.parse.quote(message)
    return f"https://api.whatsapp.com/send?phone={clean_digits}&text={encoded}"

def log_whatsapp_dispatch(
    db: Session,
    invoice_id: int,
    member_id: int,
    phone_number: str,
    message: str,
    status: str = "SENT",
    provider_response: str = "Direct WhatsApp Web Link Generated"
) -> WhatsAppLog:
    log_entry = WhatsAppLog(
        invoice_id=invoice_id,
        member_id=member_id,
        phone_number=phone_number,
        message_content=message,
        status=status,
        provider_response=provider_response,
        sent_at=datetime.utcnow()
    )
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    return log_entry

