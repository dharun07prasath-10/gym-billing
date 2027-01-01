from datetime import datetime, date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.database.session import get_db
from backend.app.models.models import Member, Membership, Invoice, Payment
from backend.app.auth.security import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard & Analytics"])

@router.get("/stats")
def get_dashboard_stats(
    period: Optional[str] = Query("all_time", description="Filter: today, this_week, this_month, all_time"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    today = date.today()
    start_date = None

    if period == "today":
        start_date = today
    elif period == "this_week":
        start_date = today - timedelta(days=today.weekday())
    elif period == "this_month":
        start_date = today.replace(day=1)

    # 1. Total Members
    total_members = db.query(Member).count()

    # 2. New Registrations in period
    reg_query = db.query(Member)
    if start_date:
        reg_query = reg_query.filter(Member.registration_date >= start_date)
    new_registrations = reg_query.count()

    # 3. Active Memberships
    active_memberships = db.query(Membership).filter(
        Membership.status == "Active",
        Membership.expiry_date >= today
    ).count()

    # 4. Expired Memberships
    expired_memberships = db.query(Membership).filter(
        Membership.expiry_date < today
    ).count()

    # 5. Expiring Soon (Next 7 days)
    expiring_soon = db.query(Membership).filter(
        Membership.status == "Active",
        Membership.expiry_date >= today,
        Membership.expiry_date <= today + timedelta(days=7)
    ).count()

    # 6. Total Invoices
    inv_query = db.query(Invoice)
    if start_date:
        inv_query = inv_query.filter(Invoice.invoice_date >= start_date)
    total_invoices = inv_query.count()

    # 7. Total Amount Billed
    all_invoices = db.query(Invoice).all()
    total_amount_billed = sum(i.total_payable for i in all_invoices)

    # 8. Total Payments Received
    all_payments = db.query(Payment).all()
    total_payments_received = sum(p.amount for p in all_payments)

    # Filtered revenue if period selected
    period_invoices = all_invoices if not start_date else [i for i in all_invoices if i.invoice_date >= start_date]
    period_payments = all_payments if not start_date else [p for p in all_payments if p.payment_date >= start_date]
    period_billed = sum(i.total_payable for i in period_invoices)
    period_received = sum(p.amount for p in period_payments)

    # 9. Total Outstanding Balance
    total_outstanding_balance = sum(i.outstanding_balance for i in all_invoices)

    # 10. Recent Registrations (5)
    recent_members = db.query(Member).order_by(Member.id.desc()).limit(5).all()
    recent_members_list = [
        {
            "id": m.id,
            "member_id": m.member_id,
            "full_name": m.full_name,
            "mobile_number": m.mobile_number,
            "registration_date": m.registration_date.strftime("%Y-%m-%d")
        } for m in recent_members
    ]

    # 11. Recent Payments (5)
    recent_payments = db.query(Payment).order_by(Payment.id.desc()).limit(5).all()
    recent_payments_list = []
    for p in recent_payments:
        inv = db.query(Invoice).filter(Invoice.id == p.invoice_id).first()
        mem = db.query(Member).filter(Member.id == p.member_id).first()
        recent_payments_list.append({
            "id": p.id,
            "payment_number": p.payment_number,
            "invoice_number": inv.invoice_number if inv else "",
            "member_name": mem.full_name if mem else "Member",
            "amount": p.amount,
            "payment_method": p.payment_method,
            "payment_date": p.payment_date.strftime("%Y-%m-%d")
        })

    # 12. Card 5 (Expired 1-3 months: 30-90 days) & Card 6 (Expired > 3 months: > 90 days)
    recently_expired_list = []
    long_time_expired_list = []
    non_archived_members = db.query(Member).filter(Member.is_archived == False).all()
    for mem in non_archived_members:
        latest_ms = (
            db.query(Membership)
            .filter(Membership.member_id == mem.id)
            .order_by(Membership.id.desc())
            .first()
        )
        if not latest_ms or latest_ms.status == "PAUSED" or latest_ms.expiry_date >= today:
            continue
        days_expired = (today - latest_ms.expiry_date).days
        item = {
            "id": mem.id,
            "member_id": mem.member_id,
            "full_name": mem.full_name,
            "mobile_number": mem.mobile_number,
            "plan_name": latest_ms.plan_name,
            "expiry_date": latest_ms.expiry_date.strftime("%Y-%m-%d"),
            "days_expired": days_expired,
        }
        if 30 <= days_expired <= 90:
            recently_expired_list.append(item)
        elif days_expired > 90:
            long_time_expired_list.append(item)

    return {
        "period": period,
        "metrics": {
            "total_members": total_members,
            "new_registrations": new_registrations,
            "active_memberships": active_memberships,
            "expired_memberships": expired_memberships,
            "expiring_soon": expiring_soon,
            "recently_expired_1_to_3_months": len(recently_expired_list),
            "long_time_expired_over_3_months": len(long_time_expired_list),
            "total_invoices": total_invoices,
            "total_amount_billed": round(total_amount_billed, 2),
            "total_payments_received": round(total_payments_received, 2),
            "total_outstanding_balance": round(total_outstanding_balance, 2),
            "period_billed": round(period_billed, 2),
            "period_received": round(period_received, 2)
        },
        "recently_expired_members": recently_expired_list,
        "long_time_expired_members": long_time_expired_list,
        "recent_registrations": recent_members_list,
        "recent_payments": recent_payments_list
    }

