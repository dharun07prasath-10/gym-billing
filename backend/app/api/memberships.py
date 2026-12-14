from datetime import datetime, date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import MembershipPlan, Membership, Member, Invoice, AuditLog
from backend.app.schemas.schemas import MembershipPlanCreate, MembershipPlanResponse, MembershipRenew
from backend.app.auth.security import get_current_user, require_admin, require_permission
from backend.app.services.invoice_service import generate_next_invoice_number, calculate_invoice_totals

router = APIRouter(prefix="/api/memberships", tags=["Membership Management"])

DEFAULT_PLANS = [
    {"name": "One Month", "duration_months": 1, "duration_days": 30, "fee": 1500.0, "description": "Standard monthly gym membership"},
    {"name": "Three Months", "duration_months": 3, "duration_days": 90, "fee": 4000.0, "description": "Quarterly gym membership with discount"},
    {"name": "Six Months", "duration_months": 6, "duration_days": 180, "fee": 7500.0, "description": "Half-yearly gym membership"},
    {"name": "Twelve Months", "duration_months": 12, "duration_days": 365, "fee": 13500.0, "description": "Annual gym membership - Best Value"},
]

def init_default_plans_if_needed(db: Session):
    if db.query(MembershipPlan).count() == 0:
        for p in DEFAULT_PLANS:
            plan = MembershipPlan(
                name=p["name"],
                duration_months=p["duration_months"],
                duration_days=p["duration_days"],
                fee=p["fee"],
                description=p["description"],
                is_active=True
            )
            db.add(plan)
        db.commit()

@router.get("/plans", response_model=List[MembershipPlanResponse])
def get_plans(db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    init_default_plans_if_needed(db)
    return db.query(MembershipPlan).filter(MembershipPlan.is_active == True).all()

@router.post("/plans", response_model=MembershipPlanResponse)
def create_plan(plan_in: MembershipPlanCreate, db: Session = Depends(get_db), current_user: dict = Depends(require_admin)):
    plan = MembershipPlan(
        name=plan_in.name.strip(),
        duration_months=plan_in.duration_months,
        duration_days=plan_in.duration_days or (plan_in.duration_months * 30),
        fee=plan_in.fee,
        description=plan_in.description,
        is_active=True
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan

@router.post("/renew")
def renew_membership(
    renew_in: MembershipRenew,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("can_register_member"))
):
    member = db.query(Member).filter(Member.id == renew_in.member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    # Calculate start date & expiry date
    # If member has an active membership that hasn't expired yet, renew extends from current expiry date!
    last_mship = db.query(Membership).filter(
        Membership.member_id == member.id,
        Membership.status == "Active"
    ).order_by(Membership.expiry_date.desc()).first()

    start_date = renew_in.start_date or date.today()
    if last_mship and last_mship.expiry_date >= start_date:
        start_date = last_mship.expiry_date + timedelta(days=1)
        # Mark previous as renewed
        last_mship.status = "Renewed"
        db.add(last_mship)

    duration_days = renew_in.duration_days or (renew_in.duration_months * 30)
    expiry_date = start_date + timedelta(days=duration_days)

    fee = float(renew_in.fee)
    discount = float(renew_in.discount or 0.0)
    final_amount = max(0.0, fee - discount)

    mship = Membership(
        member_id=member.id,
        plan_id=renew_in.plan_id,
        plan_name=renew_in.plan_name,
        start_date=start_date,
        duration_text=f"{renew_in.duration_months} Month(s)" if renew_in.duration_months else f"{duration_days} Days",
        expiry_date=expiry_date,
        fee=fee,
        discount=discount,
        final_amount=final_amount,
        status="Active"
    )
    db.add(mship)
    db.commit()
    db.refresh(mship)

    # Generate renewal invoice
    inv_num, _ = generate_next_invoice_number(db, commit=True)
    totals = calculate_invoice_totals(
        subtotal=fee,
        discount=discount,
        tax_rate=0.0,
        amount_received=renew_in.amount_paid or 0.0
    )

    invoice = Invoice(
        invoice_number=inv_num,
        member_id=member.id,
        membership_id=mship.id,
        invoice_date=date.today(),
        description=f"Membership Renewal: {renew_in.plan_name}",
        subtotal=totals["subtotal"],
        discount=totals["discount"],
        tax_rate=0.0,
        tax_amount=0.0,
        total_payable=totals["total_payable"],
        amount_received=totals["amount_received"],
        outstanding_balance=totals["outstanding_balance"],
        payment_status=totals["payment_status"],
        payment_method=renew_in.payment_method or "Cash",
        notes=renew_in.notes or f"Membership renewal by {current_user['username']}",
        created_by=current_user["username"]
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    # Audit log
    db.add(AuditLog(
        username=current_user["username"],
        action="RENEW_MEMBERSHIP",
        entity_type="Membership",
        entity_id=str(mship.id),
        details=f"Renewed membership for {member.full_name} ({member.member_id}) until {expiry_date.strftime('%d-%b-%Y')}"
    ))
    db.commit()

    return {
        "message": f"Membership renewed successfully until {expiry_date.strftime('%d-%b-%Y')}.",
        "membership_id": mship.id,
        "invoice_number": invoice.invoice_number,
        "expiry_date": expiry_date.strftime("%Y-%m-%d"),
        "total_payable": invoice.total_payable,
        "amount_received": invoice.amount_received,
        "outstanding_balance": invoice.outstanding_balance
    }

