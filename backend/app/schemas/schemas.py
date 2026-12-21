from datetime import date, datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field

# Auth schemas
class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_type: str # "admin" or "coach"
    role: str
    username: str
    full_name: str
    must_change_password: bool
    permissions: List[str] = []

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class ResetPasswordRequest(BaseModel):
    new_password: str

# Coach schemas
class CoachPermissionInput(BaseModel):
    permission_key: str
    is_allowed: bool

class CoachCreate(BaseModel):
    full_name: str
    username: str
    phone: Optional[str] = None
    email: Optional[str] = None
    specialization: Optional[str] = "Fitness Trainer"
    permissions: Optional[List[str]] = [
        "can_register_member",
        "can_create_invoice",
        "can_record_payment",
        "can_view_reports",
        "can_use_ai"
    ]

class CoachUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    specialization: Optional[str] = None
    permissions: Optional[List[str]] = None

class CoachResponse(BaseModel):
    id: int
    coach_id: str
    full_name: str
    username: str
    phone: Optional[str]
    email: Optional[str]
    specialization: Optional[str]
    is_blocked: bool
    is_active: bool
    must_change_password: bool
    temporary_password_note: Optional[str]
    last_login: Optional[datetime]
    created_at: datetime
    permissions: List[str] = []

    class Config:
        from_attributes = True

# Member schemas
class MemberCreate(BaseModel):
    full_name: str
    mobile_number: str
    whatsapp_number: str
    email: Optional[str] = None
    registration_date: Optional[date] = None
    membership_plan_id: Optional[int] = None
    membership_plan_name: Optional[str] = None
    membership_duration_months: Optional[int] = 1
    membership_start_date: Optional[date] = None
    fee: Optional[float] = 0.0
    discount: Optional[float] = 0.0
    amount_paid: Optional[float] = 0.0
    payment_method: Optional[str] = "Cash"
    notes: Optional[str] = None

class MemberUpdate(BaseModel):
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    whatsapp_number: Optional[str] = None
    email: Optional[str] = None
    notes: Optional[str] = None

class MemberResponse(BaseModel):
    id: int
    member_id: str
    full_name: str
    mobile_number: str
    whatsapp_number: str
    email: Optional[str]
    registration_date: date
    notes: Optional[str]
    created_at: datetime
    active_membership: Optional[Any] = None
    total_billed: float = 0.0
    total_paid: float = 0.0
    outstanding_balance: float = 0.0

    class Config:
        from_attributes = True

# Membership plan schemas
class MembershipPlanCreate(BaseModel):
    name: str
    duration_months: int
    duration_days: int = 30
    fee: float
    description: Optional[str] = None

class MembershipPlanResponse(BaseModel):
    id: int
    name: str
    duration_months: int
    duration_days: int
    fee: float
    description: Optional[str]
    is_active: bool

    class Config:
        from_attributes = True

# Membership Renewal
class MembershipRenew(BaseModel):
    member_id: int
    plan_id: Optional[int] = None
    plan_name: str
    start_date: date
    duration_months: int = 1
    duration_days: Optional[int] = None
    fee: float
    discount: float = 0.0
    amount_paid: float = 0.0
    payment_method: str = "Cash"
    notes: Optional[str] = None

# Invoice schemas
class InvoiceItemInput(BaseModel):
    description: str
    quantity: int = 1
    unit_price: float
    total_price: float

class InvoiceCreate(BaseModel):
    member_id: int
    membership_id: Optional[int] = None
    invoice_date: Optional[date] = None
    description: Optional[str] = "Gym Membership Fee"
    subtotal: float
    discount: float = 0.0
    tax_rate: float = 0.0 # %
    amount_received: float = 0.0
    payment_method: str = "Cash"
    notes: Optional[str] = None
    items: Optional[List[InvoiceItemInput]] = []

class InvoiceResponse(BaseModel):
    id: int
    invoice_number: str
    member_id: int
    member_name: Optional[str] = None
    member_mobile: Optional[str] = None
    invoice_date: date
    description: str
    subtotal: float
    discount: float
    tax_rate: float
    tax_amount: float
    total_payable: float
    amount_received: float
    outstanding_balance: float
    payment_status: str
    payment_method: str
    notes: Optional[str]
    created_by: str
    created_at: datetime

    class Config:
        from_attributes = True

# Payment schemas
class PaymentCreate(BaseModel):
    invoice_id: int
    amount: float
    payment_date: Optional[date] = None
    payment_method: str = "Cash" # Cash, UPI, Card, Net Banking
    transaction_ref: Optional[str] = None
    notes: Optional[str] = None

class PaymentResponse(BaseModel):
    id: int
    payment_number: str
    invoice_id: int
    invoice_number: Optional[str] = None
    member_id: int
    member_name: Optional[str] = None
    amount: float
    payment_date: date
    payment_method: str
    transaction_ref: Optional[str]
    notes: Optional[str]
    received_by: str
    created_at: datetime

    class Config:
        from_attributes = True

# Invoice Sequence Settings
class InvoiceSequenceConfig(BaseModel):
    prefix: str = "BFG-INV-"
    starting_number: int = 1
    next_number: Optional[int] = None
    number_of_digits: int = 4
    financial_year_prefix: Optional[str] = ""

class InvoiceSequenceResponse(BaseModel):
    prefix: str
    starting_number: int
    current_number: int
    next_number: int
    number_of_digits: int
    financial_year_prefix: Optional[str]
    preview_format: str
    updated_by: str
    updated_at: datetime

# Branding & Settings schemas
class LogoSettingUpdate(BaseModel):
    logo_url: str
    size: Optional[int] = 48 # height in px
    light_mode_url: Optional[str] = None
    dark_mode_url: Optional[str] = None

class BackgroundImageUpdate(BaseModel):
    target_screen: str # "website" or "billing"
    image_url: str
    position: Optional[str] = "center center"
    overlay_opacity: Optional[float] = 0.7

# WhatsApp Share Request
class WhatsAppSendRequest(BaseModel):
    invoice_id: int
    phone_number: Optional[str] = None
    custom_note: Optional[str] = None


# Membership Pack Change Schemas
class MembershipChangeRequest(BaseModel):
    member_id: int
    new_plan_id: int
    effective_date: date
    retain_existing_duration: bool = True
    new_duration_months: Optional[int] = None
    new_duration_days: Optional[int] = None
    reason: Optional[str] = None
