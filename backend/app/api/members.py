import csv
import io
from datetime import datetime, date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import Member, Membership, Invoice, Payment, AuditLog
from backend.app.schemas.schemas import MemberCreate, MemberUpdate, MemberResponse
from backend.app.auth.security import get_current_user, require_permission
from backend.app.services.invoice_service import generate_next_invoice_number, calculate_invoice_totals

router = APIRouter(prefix="/api/members", tags=["Member Registration & Management"])

def generate_member_id(db: Session) -> str:
    count = db.query(Member).count() + 1
    m_id = f"BFM-{str(count).zfill(4)}"
    while db.query(Member).filter(Member.member_id == m_id).first():
        count += 1
        m_id = f"BFM-{str(count).zfill(4)}"
    return m_id

@router.get("", response_model=List[MemberResponse])
def list_members(
    search: Optional[str] = Query(None, description="Search by name, phone, or member ID"),
    archived: bool = Query(False, description="Show archived members"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    query = db.query(Member).filter(Member.is_archived == archived)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (Member.full_name.ilike(s)) |
            (Member.mobile_number.like(s)) |
            (Member.member_id.ilike(s))
        )

    members = query.order_by(Member.id.desc()).all()
    results = []
    for m in members:
        # Active membership
        active_mem = db.query(Membership).filter(
            Membership.member_id == m.id,
            Membership.status == "Active"
        ).order_by(Membership.expiry_date.desc()).first()

        # Invoices summary
        invoices = db.query(Invoice).filter(Invoice.member_id == m.id).all()
        total_billed = sum(i.total_payable for i in invoices)
        total_paid = sum(i.amount_received for i in invoices)
        outstanding = sum(i.outstanding_balance for i in invoices)

        active_mem_dict = None
        if active_mem:
            active_mem_dict = {
                "id": active_mem.id,
                "plan_name": active_mem.plan_name,
                "start_date": active_mem.start_date.strftime("%Y-%m-%d"),
                "expiry_date": active_mem.expiry_date.strftime("%Y-%m-%d"),
                "status": active_mem.status,
                "is_expired": active_mem.expiry_date < date.today()
            }

        results.append(MemberResponse(
            id=m.id,
            member_id=m.member_id,
            full_name=m.full_name,
            mobile_number=m.mobile_number,
            whatsapp_number=m.whatsapp_number,
            email=m.email,
            registration_date=m.registration_date,
            notes=m.notes,
            created_at=m.created_at,
            active_membership=active_mem_dict,
            total_billed=round(total_billed, 2),
            total_paid=round(total_paid, 2),
            outstanding_balance=round(outstanding, 2)
        ))
    return results

@router.post("", response_model=MemberResponse)
def create_member(
    member_in: MemberCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("can_register_member"))
):
    clean_mobile = member_in.mobile_number.strip()
    # Check duplicate phone
    existing = db.query(Member).filter(Member.mobile_number == clean_mobile).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Duplicate registration: Member with mobile {clean_mobile} already exists ({existing.full_name}, ID: {existing.member_id})."
        )

    member_id = generate_member_id(db)
    reg_date = member_in.registration_date or date.today()

    member = Member(
        member_id=member_id,
        full_name=member_in.full_name.strip(),
        mobile_number=clean_mobile,
        whatsapp_number=member_in.whatsapp_number.strip() or clean_mobile,
        email=member_in.email,
        registration_date=reg_date,
        notes=member_in.notes
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    # If membership plan details provided, create initial membership & invoice
    active_mem_dict = None
    if member_in.membership_plan_name or member_in.fee > 0:
        plan_name = member_in.membership_plan_name or "Standard Membership"
        start_d = member_in.membership_start_date or reg_date
        months = member_in.membership_duration_months or 1
        expiry_d = start_d + timedelta(days=months * 30)

        fee = float(member_in.fee or 0.0)
        discount = float(member_in.discount or 0.0)
        final_amount = max(0.0, fee - discount)

        mship = Membership(
            member_id=member.id,
            plan_name=plan_name,
            start_date=start_d,
            duration_text=f"{months} Month(s)",
            expiry_date=expiry_d,
            fee=fee,
            discount=discount,
            final_amount=final_amount,
            status="Active"
        )
        db.add(mship)
        db.commit()
        db.refresh(mship)

        # Generate invoice
        inv_num, _ = generate_next_invoice_number(db, commit=True)
        totals = calculate_invoice_totals(
            subtotal=fee,
            discount=discount,
            tax_rate=0.0,
            amount_received=member_in.amount_paid or 0.0
        )

        invoice = Invoice(
            invoice_number=inv_num,
            member_id=member.id,
            membership_id=mship.id,
            invoice_date=reg_date,
            description=f"Membership Registration: {plan_name}",
            subtotal=totals["subtotal"],
            discount=totals["discount"],
            tax_rate=0.0,
            tax_amount=0.0,
            total_payable=totals["total_payable"],
            amount_received=totals["amount_received"],
            outstanding_balance=totals["outstanding_balance"],
            payment_status=totals["payment_status"],
            payment_method=member_in.payment_method or "Cash",
            notes=f"Auto-generated on member registration by {current_user['username']}",
            created_by=current_user["username"]
        )
        db.add(invoice)
        db.commit()
        db.refresh(invoice)

        # If payment made on spot, record Payment entry
        if member_in.amount_paid and member_in.amount_paid > 0:
            now_dt = datetime.utcnow()
            payment = Payment(
                payment_number=f"PAY-{now_dt.strftime('%Y%m%d')}-{str(invoice.id).zfill(4)}",
                invoice_id=invoice.id,
                member_id=member.id,
                amount=member_in.amount_paid,
                payment_date=reg_date,
                payment_method=member_in.payment_method or "Cash",
                notes="Initial registration payment",
                received_by=current_user["username"]
            )
            db.add(payment)
            db.commit()

        active_mem_dict = {
            "id": mship.id,
            "plan_name": mship.plan_name,
            "start_date": mship.start_date.strftime("%Y-%m-%d"),
            "expiry_date": mship.expiry_date.strftime("%Y-%m-%d"),
            "status": mship.status,
            "is_expired": False
        }

    # Audit log
    db.add(AuditLog(
        username=current_user["username"],
        action="REGISTER_MEMBER",
        entity_type="Member",
        entity_id=member.member_id,
        details=f"Registered member {member.full_name} ({member.member_id})"
    ))
    db.commit()

    return MemberResponse(
        id=member.id,
        member_id=member.member_id,
        full_name=member.full_name,
        mobile_number=member.mobile_number,
        whatsapp_number=member.whatsapp_number,
        email=member.email,
        registration_date=member.registration_date,
        notes=member.notes,
        created_at=member.created_at,
        active_membership=active_mem_dict,
        total_billed=totals["total_payable"] if active_mem_dict else 0.0,
        total_paid=totals["amount_received"] if active_mem_dict else 0.0,
        outstanding_balance=totals["outstanding_balance"] if active_mem_dict else 0.0
    )

@router.get("/{member_id_num}")
def get_member_detail(member_id_num: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    member = db.query(Member).filter(Member.id == member_id_num).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    memberships = db.query(Membership).filter(Membership.member_id == member.id).order_by(Membership.id.desc()).all()
    invoices = db.query(Invoice).filter(Invoice.member_id == member.id).order_by(Invoice.id.desc()).all()
    payments = db.query(Payment).filter(Payment.member_id == member.id).order_by(Payment.id.desc()).all()

    return {
        "member": {
            "id": member.id,
            "member_id": member.member_id,
            "full_name": member.full_name,
            "mobile_number": member.mobile_number,
            "whatsapp_number": member.whatsapp_number,
            "email": member.email,
            "registration_date": member.registration_date,
            "notes": member.notes,
            "created_at": member.created_at
        },
        "memberships": [
            {
                "id": m.id,
                "plan_name": m.plan_name,
                "start_date": m.start_date,
                "expiry_date": m.expiry_date,
                "duration_text": m.duration_text,
                "fee": m.fee,
                "discount": m.discount,
                "final_amount": m.final_amount,
                "status": m.status,
                "is_expired": m.expiry_date < date.today()
            } for m in memberships
        ],
        "invoices": [
            {
                "id": i.id,
                "invoice_number": i.invoice_number,
                "invoice_date": i.invoice_date,
                "description": i.description,
                "total_payable": i.total_payable,
                "amount_received": i.amount_received,
                "outstanding_balance": i.outstanding_balance,
                "payment_status": i.payment_status,
                "payment_method": i.payment_method
            } for i in invoices
        ],
        "payments": [
            {
                "id": p.id,
                "payment_number": p.payment_number,
                "invoice_id": p.invoice_id,
                "amount": p.amount,
                "payment_date": p.payment_date,
                "payment_method": p.payment_method,
                "received_by": p.received_by
            } for p in payments
        ],
        "financial_summary": {
            "total_billed": round(sum(i.total_payable for i in invoices), 2),
            "total_paid": round(sum(i.amount_received for i in invoices), 2),
            "outstanding_balance": round(sum(i.outstanding_balance for i in invoices), 2)
        }
    }

@router.put("/{member_id_num}")
def update_member(
    member_id_num: int,
    member_in: MemberUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("can_register_member"))
):
    member = db.query(Member).filter(Member.id == member_id_num).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    if member_in.full_name is not None:
        member.full_name = member_in.full_name.strip()
    if member_in.mobile_number is not None:
        clean = member_in.mobile_number.strip()
        # Verify uniqueness if changing
        dup = db.query(Member).filter(Member.mobile_number == clean, Member.id != member.id).first()
        if dup:
            raise HTTPException(status_code=400, detail="Mobile number already in use by another member.")
        member.mobile_number = clean
    if member_in.whatsapp_number is not None:
        member.whatsapp_number = member_in.whatsapp_number.strip()
    if member_in.email is not None:
        member.email = member_in.email
    if member_in.notes is not None:
        member.notes = member_in.notes

    member.updated_at = datetime.utcnow()
    db.add(member)
    db.add(AuditLog(
        username=current_user["username"],
        action="UPDATE_MEMBER",
        entity_type="Member",
        entity_id=member.member_id,
        details=f"Updated details for member {member.member_id}"
    ))
    db.commit()
    return {"message": "Member details updated successfully."}

@router.get("/export/csv")
def export_members_csv(db: Session = Depends(get_db), current_user: dict = Depends(require_permission("can_view_reports"))):
    members = db.query(Member).order_by(Member.id.asc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Member ID", "Full Name", "Mobile Number", "WhatsApp Number", "Email",
        "Registration Date", "Active Plan", "Expiry Date", "Total Billed", "Total Paid", "Outstanding Balance"
    ])

    for m in members:
        active_mem = db.query(Membership).filter(Membership.member_id == m.id, Membership.status == "Active").order_by(Membership.expiry_date.desc()).first()
        plan_name = active_mem.plan_name if active_mem else "None"
        exp_date = active_mem.expiry_date.strftime("%Y-%m-%d") if active_mem else ""
        invoices = db.query(Invoice).filter(Invoice.member_id == m.id).all()
        billed = sum(i.total_payable for i in invoices)
        paid = sum(i.amount_received for i in invoices)
        balance = sum(i.outstanding_balance for i in invoices)

        writer.writerow([
            m.member_id, m.full_name, m.mobile_number, m.whatsapp_number, m.email or "",
            m.registration_date.strftime("%Y-%m-%d"), plan_name, exp_date,
            f"{billed:.2f}", f"{paid:.2f}", f"{balance:.2f}"
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=battle_fitness_members.csv"}
    )



@router.post("/{member_id}/archive")
def archive_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("manage_members")),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    member.is_archived = True
    member.is_active = False
    member.archived_at = datetime.utcnow()
    db.add(
        AuditLog(
            actor_username=current_user["username"],
            actor_role=current_user["role"],
            action="ARCHIVE_MEMBER",
            target_type="Member",
            target_id=str(member.id),
            details=f"Archived member {member.full_name} ({member.member_id})",
        )
    )
    db.commit()
    return {"message": f"Member {member.full_name} archived", "is_archived": True}


@router.post("/{member_id}/restore")
def restore_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("manage_members")),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    member.is_archived = False
    member.is_active = True
    member.archived_at = None
    db.add(
        AuditLog(
            actor_username=current_user["username"],
            actor_role=current_user["role"],
            action="RESTORE_MEMBER",
            target_type="Member",
            target_id=str(member.id),
            details=f"Restored member {member.full_name} ({member.member_id})",
        )
    )
    db.commit()
    return {"message": f"Member {member.full_name} restored", "is_archived": False}
