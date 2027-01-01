from datetime import datetime, date, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import MembershipPlan, Membership, Member, Invoice, AuditLog, MembershipChangeHistory
from backend.app.schemas.schemas import MembershipPlanCreate, MembershipPlanResponse, MembershipRenew, MembershipChangeRequest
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



def _compute_pack_change(db: Session, data: MembershipChangeRequest):
    member = db.query(Member).filter(Member.id == data.member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    new_plan = db.query(MembershipPlan).filter(MembershipPlan.id == data.new_plan_id).first()
    if not new_plan:
        raise HTTPException(status_code=404, detail="Selected membership plan not found")

    current_membership = (
        db.query(Membership)
        .filter(Membership.member_id == member.id)
        .order_by(Membership.id.desc())
        .first()
    )

    prev_plan_name = current_membership.plan_name if current_membership else "None"
    prev_price = float(current_membership.final_amount) if current_membership else 0.0
    prev_expiry = current_membership.expiry_date if current_membership else None

    # Sum all payments / received amounts on member's invoices
    member_invoices = db.query(Invoice).filter(Invoice.member_id == member.id).all()
    amount_already_paid = sum(float(inv.amount_received or 0.0) for inv in member_invoices)
    existing_outstanding = sum(float(inv.outstanding_balance or 0.0) for inv in member_invoices)

    new_price = float(new_plan.fee)
    price_difference = round(new_price - prev_price, 2)
    additional_payable = max(0.0, price_difference)
    credit_adjustment = max(0.0, -price_difference)

    if data.retain_existing_duration and prev_expiry:
        new_expiry = prev_expiry
        new_months = current_membership.duration_months if current_membership else new_plan.duration_months
        new_days = current_membership.duration_days if current_membership else new_plan.duration_days
    else:
        new_months = data.new_duration_months or new_plan.duration_months
        new_days = data.new_duration_days or new_plan.duration_days
        new_expiry = data.effective_date + timedelta(days=new_days)

    return {
        "member": member,
        "new_plan": new_plan,
        "current_membership": current_membership,
        "prev_plan_name": prev_plan_name,
        "prev_price": prev_price,
        "new_price": new_price,
        "price_difference": price_difference,
        "amount_already_paid": amount_already_paid,
        "existing_outstanding": existing_outstanding,
        "additional_payable": additional_payable,
        "credit_adjustment": credit_adjustment,
        "prev_expiry": prev_expiry,
        "new_expiry": new_expiry,
        "new_months": new_months,
        "new_days": new_days,
    }


@router.post("/change-pack/preview")
def preview_membership_pack_change(
    data: MembershipChangeRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("manage_memberships")),
):
    calc = _compute_pack_change(db, data)
    return {
        "member_id": calc["member"].id,
        "member_code": calc["member"].member_id,
        "member_name": calc["member"].full_name,
        "current_plan": calc["prev_plan_name"],
        "new_plan": calc["new_plan"].name,
        "previous_price": calc["prev_price"],
        "new_price": calc["new_price"],
        "price_difference": calc["price_difference"],
        "amount_already_paid": calc["amount_already_paid"],
        "outstanding_balance": calc["existing_outstanding"],
        "additional_payable": calc["additional_payable"],
        "credit_adjustment": calc["credit_adjustment"],
        "effective_date": data.effective_date.isoformat(),
        "previous_expiry_date": calc["prev_expiry"].isoformat() if calc["prev_expiry"] else None,
        "new_expiry_date": calc["new_expiry"].isoformat(),
    }


@router.post("/change-pack")
def execute_membership_pack_change(
    data: MembershipChangeRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("manage_memberships")),
):
    calc = _compute_pack_change(db, data)
    member = calc["member"]
    new_plan = calc["new_plan"]
    current_membership = calc["current_membership"]
    actor = current_user["username"]

    # Update existing membership or create if none
    if current_membership:
        current_membership.plan_id = new_plan.id
        current_membership.plan_name = new_plan.name
        current_membership.start_date = data.effective_date
        current_membership.duration_months = calc["new_months"]
        current_membership.duration_days = calc["new_days"]
        current_membership.expiry_date = calc["new_expiry"]
        current_membership.membership_fee = calc["new_price"]
        current_membership.final_amount = calc["new_price"]
        membership_ref = current_membership
    else:
        membership_ref = Membership(
            member_id=member.id,
            plan_id=new_plan.id,
            plan_name=new_plan.name,
            start_date=data.effective_date,
            duration_months=calc["new_months"],
            duration_days=calc["new_days"],
            expiry_date=calc["new_expiry"],
            membership_fee=calc["new_price"],
            discount=0.0,
            final_amount=calc["new_price"],
            status="Active",
        )
        db.add(membership_ref)
        db.flush()

    adjustment_inv_num = None
    if calc["additional_payable"] > 0:
        adjustment_inv_num = generate_next_invoice_number(db)
        totals = calculate_invoice_totals(
            subtotal=calc["additional_payable"],
            discount=0.0,
            tax_amount=0.0,
            amount_received=0.0,
        )
        adj_inv = Invoice(
            invoice_number=adjustment_inv_num,
            invoice_date=data.effective_date,
            member_id=member.id,
            customer_name=member.full_name,
            contact_number=member.mobile_number,
            membership_plan=new_plan.name,
            membership_start_date=data.effective_date,
            membership_expiry_date=calc["new_expiry"],
            description=f"Plan Change Adjustment: {calc['prev_plan_name']} -> {new_plan.name}",
            subtotal=totals["subtotal"],
            discount=0.0,
            tax_amount=0.0,
            total_payable=totals["total_payable"],
            amount_received=0.0,
            outstanding_balance=totals["outstanding_balance"],
            payment_status="Unpaid",
            payment_method="Cash",
            is_finalized=True,
            created_by=actor,
        )
        db.add(adj_inv)

    history = MembershipChangeHistory(
        member_id=member.id,
        membership_id=membership_ref.id,
        previous_plan_name=calc["prev_plan_name"],
        new_plan_name=new_plan.name,
        previous_price=calc["prev_price"],
        new_price=calc["new_price"],
        price_difference=calc["price_difference"],
        amount_already_paid=calc["amount_already_paid"],
        additional_payable=calc["additional_payable"],
        credit_adjustment=calc["credit_adjustment"],
        effective_date=data.effective_date,
        previous_expiry_date=calc["prev_expiry"],
        new_expiry_date=calc["new_expiry"],
        retain_existing_duration=data.retain_existing_duration,
        reason=data.reason,
        adjustment_invoice_number=adjustment_inv_num,
        changed_by=actor,
    )
    db.add(history)

    db.add(
        AuditLog(
    username=actor,
    action="CHANGE_MEMBERSHIP_PACK",
    entity_type="Member",
    entity_id=str(member.id),
       )
    )
    
    db.commit()
    
    return {
        "message": f"Membership pack changed to {new_plan.name}",
        "adjustment_invoice_number": adjustment_inv_num,
        "new_expiry_date": calc["new_expiry"].isoformat(),
    }


@router.get("/change-history/{member_id}")
def get_membership_change_history(
    member_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = (
        db.query(MembershipChangeHistory)
        .filter(MembershipChangeHistory.member_id == member_id)
        .order_by(MembershipChangeHistory.id.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "previous_plan_name": r.previous_plan_name,
            "new_plan_name": r.new_plan_name,
            "previous_price": r.previous_price,
            "new_price": r.new_price,
            "price_difference": r.price_difference,
            "amount_already_paid": r.amount_already_paid,
            "additional_payable": r.additional_payable,
            "credit_adjustment": r.credit_adjustment,
            "effective_date": r.effective_date.isoformat(),
            "new_expiry_date": r.new_expiry_date.isoformat(),
            "reason": r.reason,
            "adjustment_invoice_number": r.adjustment_invoice_number,
            "changed_by": r.changed_by,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]
@router.post("/{member_id}/pause")
def pause_membership(
    member_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("manage_memberships")),
):
    reason = (payload.get("reason") or "").strip()

    if not reason:
        raise HTTPException(
            status_code=400,
            detail="Pause reason is required"
        )

    membership = (
        db.query(Membership)
        .filter(
            Membership.member_id == member_id,
            Membership.status == "Active"
        )
        .order_by(Membership.id.desc())
        .first()
    )

    if not membership:
        raise HTTPException(
            status_code=404,
            detail="No active membership found to pause"
        )

    today = date.today()

    membership.status = "PAUSED"
    membership.paused_at = today
    membership.pause_reason = reason

    db.add(AuditLog(
        username=current_user["username"],
        action="PAUSE_MEMBERSHIP",
        entity_type="Member",
        entity_id=str(member_id),
        details=f"Paused membership {membership.plan_name} on {today}. Reason: {reason}",
    ))

    db.commit()

    return {
        "message": "Membership paused",
        "status": "PAUSED",
        "paused_at": today.isoformat()
    }

@router.post("/{member_id}/resume")
def resume_membership(
    member_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_permission("manage_memberships")),
):
    membership = (
        db.query(Membership)
        .filter(
            Membership.member_id == member_id,
            Membership.status == "PAUSED"
        )
        .order_by(Membership.id.desc())
        .first()
    )

    if not membership:
        raise HTTPException(status_code=404, detail="No paused membership found to resume")

    today = date.today()

    paused_days = (
        max(0, (today - membership.paused_at).days)
        if membership.paused_at else 0
    )

    membership.expiry_date += timedelta(days=paused_days)
    membership.total_paused_days = (membership.total_paused_days or 0) + paused_days
    membership.resumed_at = today
    membership.status = "Active"

    db.add(AuditLog(
        username=current_user["username"],
        action="RESUME_MEMBERSHIP",
        entity_type="Member",
        entity_id=str(member_id),
        details=f"Resumed membership {membership.plan_name} on {today}. Extended by {paused_days} days.",
    ))

    db.commit()

    return {
        "message": "Membership resumed",
        "status": "Active",
        "paused_days": paused_days,
        "new_expiry_date": membership.expiry_date.isoformat(),
    }


@router.post("/send-expiry-reminders")
def send_two_day_expiry_reminders(
    db: Session = Depends(get_db),
    current_user=Depends(require_admin),
):
    import os
    import requests
    from backend.app.models.models import WhatsAppLog, AppSetting

    target_date = date.today() + timedelta(days=2)
    expiring = (
        db.query(Membership)
        .filter(Membership.status == "Active", Membership.expiry_date == target_date)
        .all()
    )

    wa_token = os.getenv("WHATSAPP_API_TOKEN", "").strip()
    wa_phone_id = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "").strip()
    sender_setting = db.query(AppSetting).filter(AppSetting.setting_key == "notification_sender_number").first()
    sender_number = sender_setting.setting_value if sender_setting else ""

    sent_count = 0
    skipped_count = 0
    failed_count = 0

    for ms in expiring:
        member = db.query(Member).filter(Member.id == ms.member_id, Member.is_archived == False).first()
        if not member:
            continue

        marker = f"EXPIRY_2DAY:{ms.id}:{ms.expiry_date.isoformat()}"
        already_sent = (
            db.query(WhatsAppLog)
            .filter(WhatsAppLog.recipient_phone == member.mobile_number, WhatsAppLog.message_text.contains(marker), WhatsAppLog.provider_status == "SENT")
            .first()
        )
        if already_sent:
            skipped_count += 1
            continue

        msg_text = (
            f"Hello {member.full_name}, your BATTLE FITNESS membership will expire in 2 days "
            f"({ms.expiry_date.isoformat()}). Please renew your membership to continue your fitness journey. [{marker}]"
        )

        if not wa_token or not wa_phone_id:
            db.add(WhatsAppLog(
                recipient_phone=member.mobile_number,
                message_text=msg_text,
                provider_status="NOT_CONFIGURED",
                provider_response=f"WhatsApp Business Cloud API credentials missing. Sender: {sender_number or 'Unset'}",
            ))
            failed_count += 1
            continue

        try:
            phone = member.whatsapp_number or member.mobile_number
            if len(phone) == 10:
                phone = "91" + phone
            resp = requests.post(
                f"https://graph.facebook.com/v19.0/{wa_phone_id}/messages",
                headers={"Authorization": f"Bearer {wa_token}", "Content-Type": "application/json"},
                json={"messaging_product": "whatsapp", "to": phone, "type": "text", "text": {"body": msg_text}},
                timeout=10,
            )
            status_str = "SENT" if resp.status_code in (200, 201) else "FAILED"
            if status_str == "SENT":
                sent_count += 1
            else:
                failed_count += 1
            db.add(WhatsAppLog(
                recipient_phone=member.mobile_number,
                message_text=msg_text,
                provider_status=status_str,
                provider_response=resp.text[:500],
            ))
        except Exception as exc:
            failed_count += 1
            db.add(WhatsAppLog(
                recipient_phone=member.mobile_number,
                message_text=msg_text,
                provider_status="FAILED",
                provider_response=str(exc)[:500],
            ))

    db.commit()
    return {
        "target_expiry_date": target_date.isoformat(),
        "sent": sent_count,
        "skipped_duplicates": skipped_count,
        "failed_or_unconfigured": failed_count,
        "provider_configured": bool(wa_token and wa_phone_id),
    }
