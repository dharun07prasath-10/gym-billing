from datetime import datetime, date
from typing import Optional, Dict, Any, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import text
from fastapi import HTTPException
from backend.app.models.models import InvoiceSequence, Invoice, InvoiceItem, Payment, Member, AuditLog

def format_invoice_number(prefix: str, number: int, digits: int, fy_prefix: Optional[str] = "") -> str:
    padded = str(number).zfill(digits)
    fy = fy_prefix or ""
    return f"{fy}{prefix}{padded}"

def get_or_create_sequence(db: Session) -> InvoiceSequence:
    seq = db.query(InvoiceSequence).first()
    if not seq:
        seq = InvoiceSequence(
            prefix="BFG-INV-",
            starting_number=1,
            current_number=0,
            next_number=1,
            number_of_digits=4,
            financial_year_prefix="",
            preview_format="BFG-INV-0001",
            updated_by="System"
        )
        db.add(seq)
        db.commit()
        db.refresh(seq)
    return seq

def generate_next_invoice_number(db: Session, commit: bool = False) -> Tuple[str, int]:
    """
    Safely generates the next invoice number inside a database transaction.
    If commit=False (preview), it doesn't increment the sequence.
    If commit=True (finalization), it atomically increments and updates the sequence.
    """
    seq = get_or_create_sequence(db)

    # Determine sequence target
    if seq.current_number < seq.starting_number:
        target_number = seq.starting_number
    else:
        target_number = seq.next_number

    inv_str = format_invoice_number(
        prefix=seq.prefix,
        number=target_number,
        digits=seq.number_of_digits,
        fy_prefix=seq.financial_year_prefix
    )

    if commit:
        # Check if already exists in Invoice table to avoid collisions
        while db.query(Invoice).filter(Invoice.invoice_number == inv_str).first() is not None:
            target_number += 1
            inv_str = format_invoice_number(
                prefix=seq.prefix,
                number=target_number,
                digits=seq.number_of_digits,
                fy_prefix=seq.financial_year_prefix
            )

        seq.current_number = target_number
        seq.next_number = target_number + 1
        seq.updated_at = datetime.utcnow()
        db.add(seq)
        db.flush()

    return inv_str, target_number

def calculate_invoice_totals(
    subtotal: float,
    discount: float = 0.0,
    tax_rate: float = 0.0,
    amount_received: float = 0.0
) -> Dict[str, float]:
    discounted_subtotal = max(0.0, subtotal - discount)
    tax_amount = round(discounted_subtotal * (tax_rate / 100.0), 2)
    total_payable = round(discounted_subtotal + tax_amount, 2)
    amount_received = round(max(0.0, amount_received), 2)
    outstanding_balance = round(total_payable - amount_received, 2)

    if total_payable == 0:
        payment_status = "Fully Paid"
    elif amount_received >= total_payable:
        payment_status = "Fully Paid" if outstanding_balance == 0 else "Overpaid"
    elif amount_received > 0:
        payment_status = "Partially Paid"
    else:
        payment_status = "Unpaid"

    return {
        "subtotal": round(subtotal, 2),
        "discount": round(discount, 2),
        "tax_rate": round(tax_rate, 2),
        "tax_amount": tax_amount,
        "total_payable": total_payable,
        "amount_received": amount_received,
        "outstanding_balance": outstanding_balance,
        "payment_status": payment_status
    }

def record_invoice_payment(
    db: Session,
    invoice_id: int,
    amount: float,
    payment_method: str = "Cash",
    transaction_ref: Optional[str] = None,
    notes: Optional[str] = None,
    received_by: str = "System"
) -> Payment:
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than zero.")

    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    # Unique payment number e.g. PAY-20261114-xxxx
    now = datetime.utcnow()
    rand_seq = db.query(Payment).count() + 1
    payment_number = f"PAY-{now.strftime('%Y%m%d')}-{str(rand_seq).zfill(4)}"

    payment = Payment(
        payment_number=payment_number,
        invoice_id=invoice.id,
        member_id=invoice.member_id,
        amount=round(amount, 2),
        payment_date=now.date(),
        payment_method=payment_method,
        transaction_ref=transaction_ref,
        notes=notes,
        received_by=received_by
    )
    db.add(payment)

    # Re-calculate totals
    new_received = round(invoice.amount_received + amount, 2)
    new_balance = round(invoice.total_payable - new_received, 2)

    invoice.amount_received = new_received
    invoice.outstanding_balance = new_balance
    if new_balance <= 0:
        invoice.payment_status = "Fully Paid" if new_balance == 0 else "Overpaid"
    elif new_received > 0:
        invoice.payment_status = "Partially Paid"
    else:
        invoice.payment_status = "Unpaid"

    invoice.updated_at = datetime.utcnow()
    db.add(invoice)

    # Audit log
    audit = AuditLog(
        username=received_by,
        action="RECORD_PAYMENT",
        entity_type="Payment",
        entity_id=payment_number,
        details=f"Recorded payment of ₹{amount} against invoice {invoice.invoice_number}. New balance: ₹{new_balance}."
    )
    db.add(audit)
    db.commit()
    db.refresh(payment)
    return payment

