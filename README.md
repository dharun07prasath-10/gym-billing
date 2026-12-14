# BATTLE FITNESS — AI-Powered Gym Management, Membership Database, Billing & Automation System

**Location:** Kilvelur, Tamil Nadu, India  
**AI Agent:** BATTLE AI GYM AGENT  
**Branding:** Official BATTLE FITNESS Brand Identity (Black & Deep Red)  

---

## 1. System Overview & Technology Stack

- **Frontend:** React.js + Vite + Tailwind CSS + PWA (Progressive Web App)
  - **Deployment Platform:** Cloudflare Pages
  - **Routing:** Client-side SPA routing supported via `public/_redirects` (`/* /index.html 200`)
  - **Configurable API URL:** `VITE_API_BASE_URL`
- **Backend:** Python FastAPI + SQLAlchemy + Uvicorn
  - **Deployment Platform:** Render Web Services
  - **Health Check Route:** `/health`
  - **CORS:** Configurable via `CORS_ORIGINS`
- **Database:** Persistent PostgreSQL
  - **Connection:** Secure `DATABASE_URL` environment variable
  - **Tables:** 15 relational tables with constraints, indexes, and migrations
  - **Local Development Fallback:** Auto-persists to SQLite `battle_fitness.db` when running locally
- **Mobile Experience:** Installable Android Progressive Web App (PWA) with manifest, service worker, touch-optimized cards, camera OCR capture, and offline fallback.

---

## 2. Permanent Administrator Accounts

Two permanent administrator accounts are automatically initialized securely on backend startup:

1. **Gym Owner:**
   - **Name:** ManiMaran
   - **Username:** `battle.owner`
   - **Role:** Owner
   - **Access Level:** Full Access
   - **Initial Temporary Password:** `BattleOwner@2026` *(prompted to change upon first login)*

2. **Creator & System Administrator:**
   - **Name:** Dharunprasath
   - **Username:** `battle.creator`
   - **Role:** System Administrator
   - **Access Level:** Full System Administration
   - **Initial Temporary Password:** `BattleCreator@2026` *(prompted to change upon first login)*

---

## 3. Dynamic Coach Management

- Fixed user accounts (such as Santhiya) have been replaced with a dynamic **ADD COACH / COACH MANAGEMENT** system (`/coaches`).
- **Features:**
  - Add new coach with auto-generated unique Coach ID (`COACH-001`, `COACH-002`, etc.).
  - Auto-generate secure temporary password displayed once to authorized admin.
  - Mandatory password change on coach's first login.
  - Granular permissions toggling (`can_register_member`, `can_create_invoice`, `can_record_payment`, `can_view_reports`, `can_use_ai`).
  - Block / Unblock: Blocking increments `session_version`, instantly revoking all active JWT sessions and denying backend API access.
  - Activate / Deactivate account.
  - Historical records, invoice audit trails, and member payments recorded by coaches are permanently preserved.

---

## 4. Centralized BATTLE FITNESS Logo & Visual Branding

The official BATTLE FITNESS logo is centrally configured and applied across **all 18 specified application locations**:

1. Public website header (`/`)
2. Admin Login page (`/login`)
3. Main Dashboard (`/dashboard`)
4. Desktop navigation
5. Mobile navigation drawer
6. Coach Management page (`/coaches`)
7. Member Registration page (`/members`)
8. Membership Management page (`/memberships`)
9. Billing Dashboard (`/billing`)
10. Create Invoice page
11. Every invoice preview
12. Every generated PDF invoice
13. Every printed A4 invoice
14. Every thermal receipt (80mm)
15. WhatsApp invoice-sharing template & links
16. Digital invoice links
17. Reports and printable exports
18. PWA application icons & manifest

> If no custom logo has been uploaded yet, the system displays a clean, high-contrast BATTLE FITNESS shield badge placeholder until the official logo is uploaded.

### Independent Background Images:
- **Main Website Background:** Configurable upload, position (`center`, `top`, `bottom`), and overlay opacity slider.
- **Billing Background Image:** Independently configurable for digital invoices. Printed A4 and thermal invoices default to a crisp, high-contrast white layout for maximum readability.

---

## 5. Professional Billing & Automatic Unique Invoice Numbering

- **Dedicated Configuration:** `BILLING CONFIGURATION / INVOICE NUMBER SETTINGS` (`/billing`).
- **Configurable Settings:**
  - Invoice Prefix (e.g., `BFG-INV-`)
  - Starting Invoice Number (e.g., `1`)
  - Next Invoice Number
  - Number of Digits / Padding (e.g., `4` digits -> `0001`)
  - Optional Financial Year Prefix (e.g., `2026-27/`)
  - Live preview format
- **Atomic Concurrency-Safe Sequence Generation:**
  - Previewing an invoice **does not** advance the sequence.
  - When an invoice is finalized, the database sequence is retrieved and incremented inside a database transaction.
  - Prevents duplicate numbers during simultaneous creation.
  - Changing the format later updates future invoices only; historical invoices are preserved.
  - Audit trail of configuration changes is maintained.
- **Balance Calculation:**
  $$\text{Outstanding Balance} = \text{Total Payable} - \text{Total Payments Received}$$
- **Multiple Payments:** Supports multiple partial payments against a single invoice.
- **Print Layouts:** Supports standard A4 layout and 80mm thermal receipts with Indian Rupees (₹).
- **WhatsApp Sharing:** 1-click sharing pre-filled with official Battle Fitness Kilvelur invoice details.
- **Bill OCR:** Camera capture & PDF upload with OCR extraction and duplicate invoice detection.

---

## 6. BATTLE AI GYM AGENT

- Supports natural-language gym operations:
  - *"Register member Rajesh phone 9876543210 1 month fee 1500"*
  - *"Find member Rahul"*
  - *"Show active members"*
  - *"Show upcoming expirations"*
  - *"Show unpaid invoices and calculate outstanding balance"*
  - *"Create invoice for member BFM-0001 amount 2000"*
  - *"Record payment of 1500 for invoice BFG-INV-0001 cash"*
  - *"Generate revenue report"*
- **Agent Workflow:**
  1. Understand intent & extract parameters.
  2. Verify user permissions.
  3. Identify missing details and prompt user.
  4. Display staging preview.
  5. Request explicit confirmation.
  6. Execute atomic backend database transaction.
  7. Verify PostgreSQL result and display confirmation.

---

## 7. Database Architecture (15 PostgreSQL Tables)

1. `admin_users`
2. `coaches`
3. `user_permissions`
4. `members`
5. `membership_plans`
6. `memberships`
7. `invoices`
8. `invoice_items`
9. `payments`
10. `ai_agent_logs`
11. `audit_logs`
12. `app_settings`
13. `background_images`
14. `whatsapp_logs`
15. `invoice_sequences`

Migrations are provided in `database/migrations/001_initial_schema.sql`.

---

## 8. Deployment Instructions

### A. Deploy Backend to Render

1. Create a new **Web Service** on Render connected to this repository (or use Render Blueprint `backend/render.yaml`).
2. Configure settings:
   - **Runtime:** `Python`
   - **Build Command:** `pip install -r backend/requirements.txt`
   - **Start Command:** `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/health`
3. Add Environment Variables on Render:
   - `DATABASE_URL`: PostgreSQL connection string from Render PostgreSQL or Supabase / Neon.
   - `JWT_SECRET`: A long random secret key.
   - `CORS_ORIGINS`: Your Cloudflare Pages domain (e.g. `https://battle-fitness.pages.dev`)

### B. Deploy Frontend to Cloudflare Pages

1. In Cloudflare Dashboard, go to **Workers & Pages** -> **Create application** -> **Pages** -> **Connect to Git**.
2. Build Settings:
   - **Framework preset:** `Vite`
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Environment Variables:
   - `VITE_API_BASE_URL`: `https://YOUR-RENDER-BACKEND.onrender.com`
4. Click **Save and Deploy**. SPA routing will automatically work via `public/_redirects`.

---

## 9. Local Development Quickstart

### Backend:
```bash
# From workspace root
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend:
```bash
cd frontend
npm install
npm run dev
```

Visit: `http://localhost:5173`
Backend Health: `http://localhost:8000/health`
API Documentation: `http://localhost:8000/docs`

