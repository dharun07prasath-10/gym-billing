from datetime import datetime, date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import Invoice, InvoiceItem, Payment, Member, Membership, AuditLog
from backend.app.schemas.schemas import InvoiceCreate, InvoiceResponse, PaymentCreate, PaymentResponse, WhatsAppSendRequest
from backend.app.auth.security import get_current_user, require_permission
from backend.app.services.invoice_service import (
    generate_next_invoice_number, calculate_invoice_totals, record_invoice_payment
)
from backend.app.services.whatsapp_service import generate_whatsapp_invoice_message, prepare_whatsapp_share_link, log_whatsapp_dispatch

router = APIRouter(prefix="/api/billing", tags=["Billing & Invoicing"])

@router.get("/invoices")
def list_invoices(
    status: Optional[str] = Query(None, description="Filter: Fully Paid, Partially Paid, Unpaid"),
    search: Optional[str] = Query(None, description="Search by invoice number or member name/phone"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    query = db.query(Invoice).join(Member, Invoice.member_id == Member.id)
    if status and status != "All":
        query = query.filter(Invoice.payment_status == status)

    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (Invoice.invoice_number.ilike(s)) |
            (Member.full_name.ilike(s)) |
            (Member.mobile_number.like(s)) |
            (Member.member_id.ilike(s))
        )

    invoices = query.order_by(Invoice.id.desc()).all()
    results = []
    for inv in invoices:
        member = inv.member
        results.append({
            "id": inv.id,
            "invoice_number": inv.invoice_number,
            "member_id": inv.member_id,
            "member_code": member.member_id if member else "",
            "customer_name": member.full_name if member else "Unknown",
            "contact_number": member.mobile_number if member else "",
            "invoice_date": inv.invoice_date.strftime("%Y-%m-%d"),
            "description": inv.description,
            "subtotal": inv.subtotal,
            "discount": inv.discount,
            "tax_rate": inv.tax_rate,
            "tax_amount": inv.tax_amount,
            "total_payable": inv.total_payable,
            "amount_received": inv.amount_received,
            "outstanding_balance": inv.outstanding_balance,
            "payment_status": inv.payment_status,
            "payment_method": inv.payment_method,
            "notes": inv.notes,
            "created_by": inv.created_by,
            "created_at": inv.created_at.strftime("%Y-%m-%d %H:%M")
        })
    return results

@router.post("/preview")
def preview_invoice(
    inv_in: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    member = db.query(Member).filter(Member.id == inv_in.member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    next_num, _ = generate_next_invoice_number(db, commit=False)
    totals = calculate_invoice_totals(
        subtotal=inv_in.subtotal,
        discount=inv_in.discount,
        tax_rate=inv_in.tax_rate,
        amount_received=inv_in.amount_received
    )

    return {
        "estimated_invoice_number": next_num,
        "member_name": member.full_name,
        "member_code": member.member_id,
        "contact_number": member.mobile_number,
        "invoice_date": (inv_in.invoice_date or date.today()).strftime("%Y-%m-%d"),
        "totals": totals
    }

@router.post("/invoices")
def create_invoice(
    inv_in: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("can_create_invoice"))
):
    member = db.query(Member).filter(Member.id == inv_in.member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    # Generate permanent invoice number atomically
    inv_number, _ = generate_next_invoice_number(db, commit=True)
    totals = calculate_invoice_totals(
        subtotal=inv_in.subtotal,
        discount=inv_in.discount,
        tax_rate=inv_in.tax_rate,
        amount_received=inv_in.amount_received
    )

    inv_date = inv_in.invoice_date or date.today()
    invoice = Invoice(
        invoice_number=inv_number,
        member_id=member.id,
        membership_id=inv_in.membership_id,
        invoice_date=inv_date,
        description=inv_in.description or "Gym Membership Fee",
        subtotal=totals["subtotal"],
        discount=totals["discount"],
        tax_rate=totals["tax_rate"],
        tax_amount=totals["tax_amount"],
        total_payable=totals["total_payable"],
        amount_received=totals["amount_received"],
        outstanding_balance=totals["outstanding_balance"],
        payment_status=totals["payment_status"],
        payment_method=inv_in.payment_method,
        notes=inv_in.notes,
        created_by=current_user["username"]
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    # Save itemized lines if provided
    if inv_in.items:
        for item in inv_in.items:
            db.add(InvoiceItem(
                invoice_id=invoice.id,
                description=item.description,
                quantity=item.quantity,
                unit_price=item.unit_price,
                total_price=item.total_price
            ))
        db.commit()

    # Record initial payment record if amount received > 0
    if totals["amount_received"] > 0:
        now_dt = datetime.utcnow()
        payment = Payment(
            payment_number=f"PAY-{now_dt.strftime('%Y%m%d')}-{str(invoice.id).zfill(4)}",
            invoice_id=invoice.id,
            member_id=member.id,
            amount=totals["amount_received"],
            payment_date=inv_date,
            payment_method=inv_in.payment_method,
            notes="Payment received upon invoice generation",
            received_by=current_user["username"]
        )
        db.add(payment)
        db.commit()

    # Audit log
    db.add(AuditLog(
        username=current_user["username"],
        action="CREATE_INVOICE",
        entity_type="Invoice",
        entity_id=invoice.invoice_number,
        details=f"Generated invoice {invoice.invoice_number} for {member.full_name} total ₹{invoice.total_payable}"
    ))
    db.commit()

    return {
        "message": "Invoice created and finalized successfully.",
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "total_payable": invoice.total_payable,
        "amount_received": invoice.amount_received,
        "outstanding_balance": invoice.outstanding_balance,
        "payment_status": invoice.payment_status
    }

@router.get("/invoices/{invoice_id}")
def get_invoice_detail(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    member = invoice.member
    membership = db.query(Membership).filter(Membership.id == invoice.membership_id).first() if invoice.membership_id else None
    items = db.query(InvoiceItem).filter(InvoiceItem.invoice_id == invoice.id).all()
    payments = db.query(Payment).filter(Payment.invoice_id == invoice.id).all()

    return {
        "invoice": {
            "id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "invoice_date": invoice.invoice_date.strftime("%Y-%m-%d"),
            "description": invoice.description,
            "subtotal": invoice.subtotal,
            "discount": invoice.discount,
            "tax_rate": invoice.tax_rate,
            "tax_amount": invoice.tax_amount,
            "total_payable": invoice.total_payable,
            "amount_received": invoice.amount_received,
            "outstanding_balance": invoice.outstanding_balance,
            "payment_status": invoice.payment_status,
            "payment_method": invoice.payment_method,
            "notes": invoice.notes,
            "created_by": invoice.created_by,
            "created_at": invoice.created_at.strftime("%Y-%m-%d %H:%M")
        },
        "customer": {
            "id": member.id,
            "member_code": member.member_id,
            "name": member.full_name,
            "mobile": member.mobile_number,
            "whatsapp": member.whatsapp_number,
            "email": member.email or ""
        },
        "membership_plan": {
            "plan_name": membership.plan_name if membership else (invoice.description or "Gym Plan"),
            "start_date": membership.start_date.strftime("%Y-%m-%d") if membership else invoice.invoice_date.strftime("%Y-%m-%d"),
            "expiry_date": membership.expiry_date.strftime("%Y-%m-%d") if membership else "",
            "duration": membership.duration_text if membership else ""
        },
        "items": [
            {
                "id": it.id,
                "description": it.description,
                "quantity": it.quantity,
                "unit_price": it.unit_price,
                "total_price": it.total_price
            } for it in items
        ],
        "payments": [
            {
                "id": p.id,
                "payment_number": p.payment_number,
                "amount": p.amount,
                "payment_date": p.payment_date.strftime("%Y-%m-%d"),
                "payment_method": p.payment_method,
                "transaction_ref": p.transaction_ref,
                "notes": p.notes,
                "received_by": p.received_by
            } for p in payments
        ],
        "gym_info": {
            "name": "BATTLE FITNESS",
            "tagline": "Unleash Your Ultimate Strength",
            "location": "Kilvelur, Tamil Nadu, India",
            "currency": "₹"
        }
    }

@router.post("/payments")
def record_payment(
    payment_in: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("can_record_payment"))
):
    payment = record_invoice_payment(
        db=db,
        invoice_id=payment_in.invoice_id,
        amount=payment_in.amount,
        payment_method=payment_in.payment_method,
        transaction_ref=payment_in.transaction_ref,
        notes=payment_in.notes,
        received_by=current_user["username"]
    )

    inv = db.query(Invoice).filter(Invoice.id == payment_in.invoice_id).first()
    return {
        "message": "Payment recorded successfully.",
        "payment_number": payment.payment_number,
        "amount_received": payment.amount,
        "new_outstanding_balance": inv.outstanding_balance,
        "payment_status": inv.payment_status
    }

@router.post("/share-whatsapp")
def share_whatsapp_invoice(
    req: WhatsAppSendRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = db.query(Invoice).filter(Invoice.id == req.invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    member = invoice.member
    phone = req.phone_number or member.whatsapp_number or member.mobile_number
    message = generate_whatsapp_invoice_message(invoice, member, req.custom_note)
    link = prepare_whatsapp_share_link(phone, message)

    log_whatsapp_dispatch(
        db=db,
        invoice_id=invoice.id,
        member_id=member.id,
        phone_number=phone,
        message=message,
        status="SENT",
        provider_response="Direct Link Generated"
    )

    return {
        "whatsapp_link": link,
        "phone": phone,
        "message": message,
        "status": "SENT"
    }

