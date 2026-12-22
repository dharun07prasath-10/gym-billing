-- BATTLE FITNESS — PostgreSQL Initial Schema (All 15 Tables)
-- Location: Kilvelur, Tamil Nadu, India
-- Safe to run repeatedly (idempotent IF NOT EXISTS).

-- 1. admin_users
CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    access_level VARCHAR(50) DEFAULT 'Full Access',
    is_active BOOLEAN DEFAULT TRUE,
    must_change_password BOOLEAN DEFAULT FALSE,
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_admin_users_username ON admin_users(username);

-- 2. coaches
CREATE TABLE IF NOT EXISTS coaches (
    id SERIAL PRIMARY KEY,
    coach_id VARCHAR(30) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    mobile VARCHAR(20),
    email VARCHAR(100),
    specialization VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    is_blocked BOOLEAN DEFAULT FALSE,
    must_change_password BOOLEAN DEFAULT TRUE,
    token_version INTEGER DEFAULT 1,
    last_login TIMESTAMP NULL,
    created_by VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_coaches_username ON coaches(username);
CREATE INDEX IF NOT EXISTS idx_coaches_coach_id ON coaches(coach_id);

-- 3. user_permissions
CREATE TABLE IF NOT EXISTS user_permissions (
    id SERIAL PRIMARY KEY,
    coach_id INTEGER NOT NULL REFERENCES coaches(id) ON DELETE CASCADE,
    permission_key VARCHAR(50) NOT NULL,
    is_allowed BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. membership_plans
CREATE TABLE IF NOT EXISTS membership_plans (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    duration_months INTEGER NOT NULL,
    duration_days INTEGER NOT NULL,
    fee DOUBLE PRECISION NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. members
CREATE TABLE IF NOT EXISTS members (
    id SERIAL PRIMARY KEY,
    member_id VARCHAR(30) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    mobile_number VARCHAR(20) UNIQUE NOT NULL,
    whatsapp_number VARCHAR(20),
    email VARCHAR(120),
    registration_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_members_member_id ON members(member_id);
CREATE INDEX IF NOT EXISTS idx_members_mobile ON members(mobile_number);

-- 6. memberships
CREATE TABLE IF NOT EXISTS memberships (
    id SERIAL PRIMARY KEY,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    plan_id INTEGER NULL REFERENCES membership_plans(id) ON DELETE SET NULL,
    plan_name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    duration_months INTEGER NOT NULL,
    duration_days INTEGER NOT NULL,
    expiry_date DATE NOT NULL,
    membership_fee DOUBLE PRECISION NOT NULL,
    discount DOUBLE PRECISION DEFAULT 0.0,
    final_amount DOUBLE PRECISION NOT NULL,
    status VARCHAR(30) DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. invoice_sequences
CREATE TABLE IF NOT EXISTS invoice_sequences (
    id SERIAL PRIMARY KEY,
    prefix VARCHAR(30) NOT NULL DEFAULT 'BFG-INV-',
    financial_year VARCHAR(20) NULL,
    starting_number INTEGER NOT NULL DEFAULT 1,
    current_number INTEGER NOT NULL DEFAULT 0,
    digits INTEGER NOT NULL DEFAULT 4,
    updated_by VARCHAR(50) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. invoices
CREATE TABLE IF NOT EXISTS invoices (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    invoice_date DATE NOT NULL,
    member_id INTEGER NULL REFERENCES members(id) ON DELETE SET NULL,
    customer_name VARCHAR(150) NOT NULL,
    contact_number VARCHAR(20) NOT NULL,
    membership_plan VARCHAR(100),
    membership_start_date DATE NULL,
    membership_expiry_date DATE NULL,
    description TEXT,
    subtotal DOUBLE PRECISION NOT NULL,
    discount DOUBLE PRECISION DEFAULT 0.0,
    tax_amount DOUBLE PRECISION DEFAULT 0.0,
    total_payable DOUBLE PRECISION NOT NULL,
    amount_received DOUBLE PRECISION DEFAULT 0.0,
    outstanding_balance DOUBLE PRECISION NOT NULL,
    payment_status VARCHAR(30) DEFAULT 'Unpaid',
    payment_method VARCHAR(50) DEFAULT 'Cash',
    ocr_source_file VARCHAR(255) NULL,
    is_finalized BOOLEAN DEFAULT TRUE,
    created_by VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_invoices_number ON invoices(invoice_number);

-- 9. invoice_items
CREATE TABLE IF NOT EXISTS invoice_items (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description VARCHAR(255) NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price DOUBLE PRECISION NOT NULL,
    total_price DOUBLE PRECISION NOT NULL
);

-- 10. payments
CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    payment_number VARCHAR(50) UNIQUE NOT NULL,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    member_id INTEGER NULL REFERENCES members(id) ON DELETE SET NULL,
    amount DOUBLE PRECISION NOT NULL,
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'Cash',
    reference_id VARCHAR(100) NULL,
    notes TEXT,
    recorded_by VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. ai_agent_logs
CREATE TABLE IF NOT EXISTS ai_agent_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NULL,
    username VARCHAR(50) NULL,
    user_query TEXT NOT NULL,
    detected_intent VARCHAR(100) NULL,
    parameters_json TEXT NULL,
    action_taken VARCHAR(100) NULL,
    status VARCHAR(50) DEFAULT 'SUCCESS',
    execution_result_json TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 12. audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor_username VARCHAR(50) NOT NULL,
    actor_role VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id VARCHAR(50) NULL,
    details TEXT,
    ip_address VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 13. app_settings
CREATE TABLE IF NOT EXISTS app_settings (
    id SERIAL PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    updated_by VARCHAR(50),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. background_images
CREATE TABLE IF NOT EXISTS background_images (
    id SERIAL PRIMARY KEY,
    image_type VARCHAR(30) UNIQUE NOT NULL,
    image_url TEXT NOT NULL,
    position VARCHAR(50) DEFAULT 'center',
    overlay_opacity DOUBLE PRECISION DEFAULT 0.7,
    updated_by VARCHAR(50),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 15. whatsapp_logs
CREATE TABLE IF NOT EXISTS whatsapp_logs (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER NULL REFERENCES invoices(id) ON DELETE SET NULL,
    recipient_phone VARCHAR(20) NOT NULL,
    message_text TEXT,
    provider_status VARCHAR(50),
    provider_response TEXT,
    sent_by VARCHAR(50),
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 16. Add active status to existing members
ALTER TABLE members
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

-- 17. membership_change_history
CREATE TABLE IF NOT EXISTS membership_change_history (
    id SERIAL PRIMARY KEY,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    membership_id INTEGER NULL REFERENCES memberships(id) ON DELETE SET NULL,
    previous_plan_name VARCHAR(100) NOT NULL,
    new_plan_name VARCHAR(100) NOT NULL,
    previous_price DOUBLE PRECISION NOT NULL,
    new_price DOUBLE PRECISION NOT NULL,
    price_difference DOUBLE PRECISION NOT NULL,
    amount_already_paid DOUBLE PRECISION DEFAULT 0.0,
    additional_payable DOUBLE PRECISION DEFAULT 0.0,
    credit_adjustment DOUBLE PRECISION DEFAULT 0.0,
    effective_date DATE NOT NULL,
    previous_expiry_date DATE NULL,
    new_expiry_date DATE NOT NULL,
    retain_existing_duration BOOLEAN DEFAULT TRUE,
    reason TEXT,
    adjustment_invoice_number VARCHAR(50) NULL,
    changed_by VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mem_change_member ON membership_change_history(member_id);

-- 18. Pause, Resume & Archive columns
ALTER TABLE members ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP NULL;
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS paused_at DATE NULL;
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS pause_reason TEXT NULL;
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS resumed_at DATE NULL;
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS total_paused_days INTEGER DEFAULT 0;
