from datetime import datetime
from sqlalchemy import (Column, Integer, String, Date, DateTime, Text, Boolean, ForeignKey, UniqueConstraint, Float
)
from sqlalchemy.orm import relationship
from backend.app.database.session import Base

# 1. admin_users
class AdminUser(Base):
    __tablename__ = "admin_users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    username = Column(String(50), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False) # "Owner", "System Administrator"
    access_level = Column(String(50), default="Full Access")
    is_active = Column(Boolean, default=True)
    must_change_password = Column(Boolean, default=False)
    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# 2. coaches
class Coach(Base):
    __tablename__ = "coaches"

    id = Column(Integer, primary_key=True, index=True)
    coach_id = Column(String(50), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    username = Column(String(50), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    phone = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    specialization = Column(String(100), default="Fitness Trainer")
    is_blocked = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    must_change_password = Column(Boolean, default=True)
    temporary_password_note = Column(String(255), nullable=True)
    session_version = Column(Integer, default=1) # Incrementing revokes active sessions
    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    permissions = relationship("UserPermission", back_populates="coach", cascade="all, delete-orphan")

# 3. user_permissions
class UserPermission(Base):
    __tablename__ = "user_permissions"

    id = Column(Integer, primary_key=True, index=True)
    coach_id = Column(Integer, ForeignKey("coaches.id", ondelete="CASCADE"), nullable=False)
    permission_key = Column(String(100), nullable=False) # e.g. can_register_member, can_create_invoice, can_record_payment, can_view_reports, can_use_ai
    is_allowed = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    coach = relationship("Coach", back_populates="permissions")

    __table_args__ = (
        UniqueConstraint("coach_id", "permission_key", name="uq_coach_permission"),
    )

# 4. members
class Member(Base):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True, index=True)
    member_id = Column(String(50), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    mobile_number = Column(String(20), unique=True, index=True, nullable=False)
    whatsapp_number = Column(String(20), nullable=False)
    email = Column(String(100), nullable=True)
    registration_date = Column(Date, default=datetime.utcnow().date)
    notes = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    is_archived = Column(Boolean, default=False, nullable=False)
    archived_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    memberships = relationship("Membership", back_populates="member", cascade="all, delete-orphan")
    invoices = relationship("Invoice", back_populates="member")
    payments = relationship("Payment", back_populates="member")

# 5. membership_plans
class MembershipPlan(Base):
    __tablename__ = "membership_plans"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False) # "One Month", "Three Months", "Six Months", "Twelve Months", "Custom"
    duration_months = Column(Integer, default=1)
    duration_days = Column(Integer, default=30)
    fee = Column(Float, nullable=False)
    description = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

# 6. memberships
class Membership(Base):
    __tablename__ = "memberships"

    id = Column(Integer, primary_key=True, index=True)
    member_id = Column(Integer, ForeignKey("members.id", ondelete="CASCADE"), nullable=False)
    plan_id = Column(Integer, ForeignKey("membership_plans.id"), nullable=True)
    plan_name = Column(String(100), nullable=False)
    start_date = Column(Date, nullable=False)
    duration_text = Column(String(50), nullable=False)
    expiry_date = Column(Date, nullable=False)
    fee = Column(Float, default=0.0)
    discount = Column(Float, default=0.0)
    final_amount = Column(Float, default=0.0)
    status = Column(String(30), default="Active") # Active, PAUSED, Expired, Renewed
    paused_at = Column(Date, nullable=True)
    pause_reason = Column(Text, nullable=True)
    resumed_at = Column(Date, nullable=True)
    total_paused_days = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    member = relationship("Member", back_populates="memberships")

# 7. invoices
class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(50), unique=True, index=True, nullable=False)
    member_id = Column(Integer, ForeignKey("members.id"), nullable=False)
    membership_id = Column(Integer, ForeignKey("memberships.id"), nullable=True)
    invoice_date = Column(Date, default=datetime.utcnow().date, nullable=False)
    description = Column(String(255), default="Gym Membership Fee")
    subtotal = Column(Float, default=0.0, nullable=False)
    discount = Column(Float, default=0.0)
    tax_rate = Column(Float, default=0.0) # In % e.g. 0 or 18%
    tax_amount = Column(Float, default=0.0)
    total_payable = Column(Float, default=0.0, nullable=False)
    amount_received = Column(Float, default=0.0, nullable=False)
    outstanding_balance = Column(Float, default=0.0, nullable=False)
    payment_status = Column(String(30), default="Unpaid") # Fully Paid, Partially Paid, Unpaid, Overpaid
    payment_method = Column(String(50), default="Cash") # Cash, UPI, Card, Net Banking
    notes = Column(Text, nullable=True)
    bill_image_url = Column(String(255), nullable=True)
    ocr_extracted_data = Column(Text, nullable=True) # JSON string
    created_by = Column(String(100), default="System")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    member = relationship("Member", back_populates="invoices")
    items = relationship("InvoiceItem", back_populates="invoice", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="invoice", cascade="all, delete-orphan")

# 8. invoice_items
class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    description = Column(String(255), nullable=False)
    quantity = Column(Integer, default=1)
    unit_price = Column(Float, default=0.0)
    total_price = Column(Float, default=0.0)

    invoice = relationship("Invoice", back_populates="items")

# 9. payments
class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    payment_number = Column(String(50), unique=True, index=True, nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    member_id = Column(Integer, ForeignKey("members.id"), nullable=False)
    amount = Column(Float, nullable=False)
    payment_date = Column(Date, default=datetime.utcnow().date, nullable=False)
    payment_method = Column(String(50), default="Cash") # Cash, UPI, Card, Net Banking
    transaction_ref = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    received_by = Column(String(100), default="System")
    created_at = Column(DateTime, default=datetime.utcnow)

    invoice = relationship("Invoice", back_populates="payments")
    member = relationship("Member", back_populates="payments")

# 10. ai_agent_logs
class AIAgentLog(Base):
    __tablename__ = "ai_agent_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    username = Column(String(50), nullable=True)
    user_query = Column(Text, nullable=False)
    detected_intent = Column(String(100), nullable=True)
    parameters_json = Column(Text, nullable=True)
    action_taken = Column(String(100), nullable=True)
    status = Column(String(50), default="SUCCESS") # SUCCESS, CONFIRMATION_REQUIRED, FAILED
    execution_result_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

# 11. audit_logs
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    username = Column(String(50), default="System")
    action = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(50), nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

# 12. app_settings
class AppSetting(Base):
    __tablename__ = "app_settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, index=True, nullable=False)
    value = Column(Text, nullable=True)
    description = Column(String(255), nullable=True)
    updated_by = Column(String(50), default="System")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# 13. background_images
class BackgroundImage(Base):
    __tablename__ = "background_images"

    id = Column(Integer, primary_key=True, index=True)
    target_screen = Column(String(50), unique=True, index=True, nullable=False) # "website", "billing"
    image_url = Column(Text, nullable=False)
    position = Column(String(50), default="center center")
    overlay_opacity = Column(Float, default=0.7)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# 14. whatsapp_logs
class WhatsAppLog(Base):
    __tablename__ = "whatsapp_logs"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=True)
    member_id = Column(Integer, ForeignKey("members.id"), nullable=True)
    phone_number = Column(String(20), nullable=False)
    message_content = Column(Text, nullable=False)
    status = Column(String(30), default="SENT") # SENT, PENDING, FAILED
    provider_response = Column(Text, nullable=True)
    sent_at = Column(DateTime, default=datetime.utcnow)

# 15. invoice_sequences
class InvoiceSequence(Base):
    __tablename__ = "invoice_sequences"

    id = Column(Integer, primary_key=True, index=True)
    prefix = Column(String(30), default="BFG-INV-", nullable=False)
    starting_number = Column(Integer, default=1, nullable=False)
    current_number = Column(Integer, default=0, nullable=False)
    next_number = Column(Integer, default=1, nullable=False)
    number_of_digits = Column(Integer, default=4, nullable=False)
    financial_year_prefix = Column(String(20), default="", nullable=True) # e.g. "2026-27/"
    preview_format = Column(String(50), default="BFG-INV-0001", nullable=False)
    updated_by = Column(String(50), default="System")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# 16. membership_change_history
class MembershipChangeHistory(Base):
    __tablename__ = "membership_change_history"

    id = Column(Integer, primary_key=True, index=True)
    member_id = Column(Integer, ForeignKey("members.id", ondelete="CASCADE"), nullable=False)
    membership_id = Column(Integer, ForeignKey("memberships.id", ondelete="SET NULL"), nullable=True)
    previous_plan_name = Column(String(100), nullable=False)
    new_plan_name = Column(String(100), nullable=False)
    previous_price = Column(Float, nullable=False)
    new_price = Column(Float, nullable=False)
    price_difference = Column(Float, nullable=False)
    amount_already_paid = Column(Float, default=0.0)
    additional_payable = Column(Float, default=0.0)
    credit_adjustment = Column(Float, default=0.0)
    effective_date = Column(Date, nullable=False)
    previous_expiry_date = Column(Date, nullable=True)
    new_expiry_date = Column(Date, nullable=False)
    retain_existing_duration = Column(Boolean, default=True)
    reason = Column(Text, nullable=True)
    adjustment_invoice_number = Column(String(50), nullable=True)
    changed_by = Column(String(50), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
