<div align="center">

# ♻️ Chakra — E-Waste Recycling Platform

**Production-ready full-stack platform for doorstep e-waste pickup, real-time tracking, device-specific rewards, secure data destruction, and environmental impact maximization.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://your-site.vercel.app)
[![API Docs](https://img.shields.io/badge/API%20Docs-Swagger-green?style=for-the-badge&logo=fastapi)](https://e-waste-pickup-platform-j428.onrender.com/docs)
[![Backend](https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render)](https://e-waste-pickup-platform-j428.onrender.com)

</div>

---

## Overview

Chakra connects residents with an e-waste pickup service through a clean, mobile-friendly web interface. Users register via phone number, schedule a free pickup from their doorstep, track the request status in real time, and earn reward points when their items are collected. A separate admin dashboard gives operators full lifecycle control — accepting, scheduling, completing, or cancelling requests — with changes reflected immediately on every user's device.

Built as a solo full-stack project to demonstrate end-to-end product development: REST API design, relational database modeling, client-side state management, and production deployment across two cloud platforms.

---

## Live Demo

| Surface | URL |
|---|---|
| **User App** | `https://e-waste-pickup-platform.vercel.app` *(update after deploy)* |
| **API Swagger Docs** | [e-waste-pickup-platform-j428.onrender.com/docs](https://e-waste-pickup-platform-j428.onrender.com/docs) |
| **Admin Dashboard** | `https://e-waste-pickup-platform.vercel.app/admin-login.html` |

> [!NOTE]
> **Test credentials (pre-seeded)**
>
> | Role | Phone | Name | Password |
> |------|-------|------|----------|
> | Customer | `9999999999` | Niharika Customer | *(no password — phone-only login)* |
> | Driver | `8888888888` | Rajesh Driver | *(no password — phone-only login)* |
> | Collection Point | `7777777777` | Amit Collection Manager | *(no password — phone-only login)* |
> | Admin | — | — | Access code: `ECO-ADMIN-2024` (via `/admin-login.html`) |
>
> Login flow: enter phone → if new user, enter name → dashboard. No OTP required.

> [!WARNING]
> **Note on Render free tier:** The backend may take 30–60 seconds to respond on the first request after a period of inactivity. This is expected behavior on the free plan.

---

## Screenshots

### Home / Dashboard

![Dashboard](images/dashboard.png)

### Schedule Pickup

![Schedule](images/schedule.png)

### Request Tracking

![Track](images/track.png)

### Admin Dashboard

![Admin](images/admin.png)

---

## Features

### 👥 Customer Dashboard
- **Multi-role Login** — Support for Customer, Driver, Collection Point, Admin roles with role-based routing
- **Phone-based Authentication** — 10-digit phone with JWT tokens (24hr expiry) and bcrypt password hashing
- **Smart Pickup Scheduling** — Device categories (Mobile/Laptop/Accessories/Large Appliances/Special) with real-time points calculation
- **Sub-categories** — Refrigerator (1200), AC (1100), Washing Machine (1050), Microwave (800), TV (900), Dishwasher (950)
- **5-Step Journey Timeline** — Real-time tracking: Collected → In Transit → At Facility → Processing → Recycled
- **Points Calculation** — Device-specific points × quantity (Mobile: 200, Laptop: 500, Accessories: 50, Large: 1000, Special: up to 1200)
- **Reward Redemption** — Cashback via Razorpay (100 points = ₹10)
- **Data-Wipe Certificates** — Auto-generated PDF with data destruction guarantee and verification URL
- **Referral System** — Share code with WhatsApp/Email, earn 500pts per successful referral
- **Promo Codes** — Redeem campaign codes (WELCOME50, REFER10, EARTH50, BULK20, etc.)
- **Recycling Impact** — See CO₂ prevented, materials recovered, landfill diverted metrics

### 🚗 Driver Dashboard
- **Job Queue** — Real-time list of assigned pickups with customer location
- **Job Management** — Accept jobs, view status, update location, call customer
- **Route Optimization** — Batch multiple pickups in one trip

### 📊 Admin Dashboard  
- **Complete Request Lifecycle** — Accept → Schedule → Complete; Cancel at any stage
- **Advanced Search & Filter** — By Request ID, category, address, phone number, status, date range
- **Real-time Statistics** — Total, Active, Completed, Cancelled, Recycled counts
- **User Management** — View profiles, manage permissions, edit user details
- **CSV Export** — RFC 4180-compliant with UTF-8 BOM for Excel/Google Sheets
- **Pickup Analytics** — Request volume trends, category breakdown, points distribution
- **Promo Code Management** — Create campaign codes with flexible discounts and usage limits

### 💳 Payment & Monetization
- **Razorpay Integration** — Secure payment processing (2.3% platform fee)
- **Payment History** — Complete transaction log per user
- **Instant Cashback** — Points deducted immediately upon payment verification

### 🔔 Notifications (Infrastructure Ready)
- **Email Notifications** — 5 templates: Pickup Scheduled, Driver Assigned, Item Collected, Item Recycled, Payment Received
- **SMS Support** — Critical updates via Twilio
- **Push Ready** — Firebase Cloud Messaging infrastructure configured

### 🔐 Security & Compliance
- **JWT Authentication** — 24-hour token expiry, bcrypt password hashing
- **RBAC** — 37 distinct permissions per role
- **Data Protection** — Military-grade data wipe certification
- **Audit Logging** — Complete activity tracking

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python 3.12 · FastAPI 0.110.0 · Uvicorn 0.29.0 |
| **Database** | PostgreSQL · SQLAlchemy 2.0.41 ORM · Pydantic 2.x |
| **Authentication** | PyJWT 2.8.1 · bcrypt 4.1.1 |
| **Payments** | Razorpay SDK 1.2.0 |
| **Frontend** | HTML5 · CSS3 · Vanilla JavaScript (no build step) |
| **Notifications** | SendGrid (email) · Twilio (SMS) · Firebase (push) |
| **Infrastructure** | Render (backend + PostgreSQL) · Vercel (frontend) |
| **Version Control** | Git with feature branches |

**Zero Frontend Build Overhead** — Static files eliminate toolchain complexity. Deploy instantly to any CDN.

**Complete Dependency Tree:**
```
fastapi==0.110.0
uvicorn==0.29.0  
python-dotenv==1.0.1
sqlalchemy==2.0.41
psycopg2-binary==2.9.9
PyJWT==2.8.1
bcrypt==4.1.1
pydantic-settings==2.1.0
razorpay==1.2.0
python-multipart==0.0.6
```

---

## Architecture

```text
┌─────────────────────────────┐        ┌─────────────────────────────────┐
│       Vercel (Frontend)     │        │        Render (Backend)         │
│  ─────────────────────────  │        │  ─────────────────────────────  │
│  index.html   → Dashboard   │        │  POST /api/requests             │
│  schedule.html → Form       │◄──────►│  GET  /api/requests/track       │
│  track.html   → Tracking    │  HTTP  │  PATCH /api/requests/{id}/status│
│  admin.html   → Admin       │        │  GET  /admin/requests           │
│  auth.js      → Shared auth │        │                                 │
│  app.js       → Form logic  │        │  FastAPI + SQLAlchemy           │
│  track.js     → Timeline    │        │  PostgreSQL (Render managed)    │
└─────────────────────────────┘        └─────────────────────────────────┘
```

**Key design decisions:**
- `auth.js` is a shared module loaded by every page — it exposes `API_BASE`, `getUser()`, `requireAuth()`, and `injectNavbar()`, keeping auth and navigation logic in one place.
- The backend normalises Indian phone numbers (strips `+91`, country code, STD prefix) so `9876543210`, `+919876543210`, and `09876543210` all resolve to the same user.
- Admin status changes call `PATCH /api/requests/{id}/status` and commit to PostgreSQL — no localStorage overrides, so every browser and device sees the same state.
- Pydantic v2 `Literal` type enforces valid categories at the schema layer before any database interaction.

---

## Project Structure

```text
e-waste-pickup-platform/
│
├── backend/
│   ├── main.py                    # FastAPI app — 50+ endpoints including payments, notifications
│   ├── models.py                  # 15 SQLAlchemy tables (User, PickupRequest, Payment, etc.)
│   ├── schemas.py                 # 50+ Pydantic v2 validation schemas
│   ├── auth_service.py            # JWT, RBAC, 37 permissions, points calculation
│   ├── notification_service.py    # Email/SMS/push templates (5 templates)
│   ├── certificate_service.py     # PDF cert generation
│   ├── promo_service.py           # Discount codes, campaign management
│   ├── referral_service.py        # Viral growth, referral tracking
│   ├── database.py                # Engine, session, DATABASE_URL from env
│   └── requirements.txt            # All dependencies including Razorpay
│
└── frontend/
    ├── index.html                 # Customer dashboard with points display
    ├── login.html                 # Phone-based authentication
    ├── schedule.html              # Pickup form with device sub-categories
    ├── track.html                 # Journey timeline tracking
    ├── disposal.html              # "How We Recycle" page with process flow
    ├── journey.html               # Detailed pickup journey visualization
    ├── admin-login.html           # Admin authentication gate
    ├── admin.html                 # Admin dashboard with analytics
    ├── admin-dashboard.html       # Enhanced admin interface
    ├── driver-dashboard.html      # Driver job queue
    ├── auth.js                    # JWT auth + multi-role routing
    ├── ux-helpers.js              # 400+ lines: notifications, validation, loading states
    ├── payment.js                 # Razorpay payment flow
    ├── referral.js                # Referral system UI
    ├── chakra-updates.js          # Profile dropdown, navbar utilities
    ├── style.css                  # Design system (Chakra brand, dark theme)
    └── style.css                  # Design system — cache-busted with ?v=21
```

---

## API Reference

### `POST /api/requests`
Create a new pickup request.

**Request body**
```json
{
  "full_name": "Niharika Modi",
  "phone_number": "9876543210",
  "address": "Flat: 1, Area: XYZ, City: Hyderabad, Pincode: 500001",
  "category": "Mobile",
  "estimated_quantity": 2,
  "preferred_date": "2026-06-01",
  "time_slot": "Morning"
}
```

Valid categories: `Mobile` · `Laptop` · `Accessories` · `Large Appliances`

**Response `200`**
```json
{
  "id": 42,
  "address": "Flat: 1, Area: XYZ, City: Hyderabad, Pincode: 500001",
  "category": "Mobile",
  "estimated_quantity": 2,
  "estimated_points": 400,
  "status": "Pending",
  "preferred_date": "2026-06-01",
  "time_slot": "Morning",
  "submitted_at": "2026-05-28T14:30:00"
}
```

---

### `GET /api/requests/track?phone={phone}`
Fetch all requests for a user by phone number.

**Response `200`**
```json
{
  "user": { "full_name": "Niharika Modi", "total_points": 400 },
  "requests": [
    {
      "id": 42,
      "category": "Mobile",
      "status": "Pending",
      "preferred_date": "2026-06-01",
      "time_slot": "Morning",
      "estimated_points": 400
    }
  ]
}
```

Returns `404` if no account exists for the given phone number.

---

### `PATCH /api/requests/{id}/status`
Update the status of a request. Called by the admin dashboard and the user cancel flow.

**Request body**
```json
{ "status": "Accepted" }
```

Valid statuses: `Pending` · `Accepted` · `Pickup Scheduled` · `Completed` · `Cancelled`

**Response `200`**
```json
{ "id": 42, "status": "Accepted" }
```

---

### `GET /admin/requests`
Return all pickup requests with joined customer data, ordered newest first.

**Response `200`** — array of request objects including `full_name` and `phone_number` from the users table.

---

## Reward Points

| Category | Points per item |
|---|---|
| Mobile Phones | 200 pts |
| Laptops | 500 pts |
| Accessories | 50 pts |
| Large Appliances | 1,000 pts |

Points are multiplied by quantity — submitting 3 laptops earns **1,500 pts**. Points are estimated at submission and credited on completion.

---

## Running Locally

### Prerequisites
- Python 3.10+
- No Node.js or build tools required

### 2. Start the backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt

# Start with auto-reload (recommended for development)
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API starts at `http://127.0.0.1:8000`.  
Interactive Swagger docs: `http://127.0.0.1:8000/docs`

**Database:** SQLite (`ewaste.db`) is created automatically on first run — no setup needed. Switch to PostgreSQL in production by setting `DATABASE_URL`.

> **Seed test users** (run once after first startup):
> ```bash
> python seed_personas.py
> ```
> This creates the 4 pre-seeded test accounts shown in the credentials table above.

### 3. Start the frontend

Keep the backend terminal running, open a new terminal:

**Option A — VS Code Live Server** *(recommended, runs on port 5500)*  
Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension → right-click `frontend/index.html` → **Open with Live Server**.

**Option B — Python HTTP server**
```bash
cd frontend
python -m http.server 5500
```

Open `http://localhost:5500` in your browser. The backend auto-detects `localhost`/`127.0.0.1` and sets `API_BASE` correctly — no manual config needed.

### 4. Login with test credentials

| Role | URL | Phone |
|------|-----|-------|
| Customer | `http://localhost:5500/login.html` | `9999999999` |
| Driver | `http://localhost:5500/login.html` | `8888888888` |
| Collection Point | `http://localhost:5500/login.html` | `7777777777` |
| Admin | `http://localhost:5500/admin-login.html` | Access code: `ECO-ADMIN-2024` |

Enter the phone number → press Continue → you are logged in. No OTP, no password.

### 5. Admin Dashboard

Navigate to `http://localhost:5500/admin-login.html` and enter:

```text
ECO-ADMIN-2024
```

---

## Deployment

### Backend → Render

1. Push repo to GitHub
2. Go to [render.com](https://render.com) → **New Web Service** → connect your repo
3. Set these fields:

| Field | Value |
|---|---|
| **Root Directory** | `backend` |
| **Runtime** | `Python 3` |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn main:app --host 0.0.0.0 --port $PORT` |

4. Add environment variables:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Internal PostgreSQL URL from your Render DB (create a free PostgreSQL on Render first) |
| `PYTHON_VERSION` | `3.12.9` |
| `ADMIN_TOKEN` | Your chosen admin password (default: `ECO-ADMIN-2024`) |

5. Deploy. Tables are created automatically on first request via `create_all()`.

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project** → import your GitHub repo
2. Set:

| Field | Value |
|---|---|
| **Root Directory** | `frontend` |
| **Build Command** | *(leave empty)* |
| **Output Directory** | `.` |

3. Before deploying, update `API_BASE` in `frontend/auth.js`:

```javascript
const API_BASE = (window.location.hostname === 'localhost' || ...)
    ? 'http://127.0.0.1:8000'
    : 'https://YOUR-APP.onrender.com';   // ← replace with your Render URL
```

4. Deploy. Static files are served directly — no build step required.

> [!TIP]
> **Render free tier cold starts:** The first request after ~15 minutes of inactivity takes 30–60 seconds. This is normal. Subsequent requests are fast. Upgrade to a paid plan to eliminate cold starts.

---

## Phase 4 Roadmap

| Feature | Status | Timeline |
|---------|--------|----------|
| Real-time GPS tracking | 📋 Designed | Q3 2026 |
| In-app chatbot support | 📋 Ready | Q3 2026 |
| Video disposal transparency | 📋 Designed | Q3 2026 |
| Advanced analytics dashboard | 📋 Designed | Q3 2026 |
| Mobile app (React Native) | 📋 Planned | Q4 2026 |
| Merchant partnerships | 📋 Planned | Q4 2026 |
| Competitive feature parity | 📋 Designed | Q3-Q4 2026 |

**Currently Phase 3 Complete:**
- ✅ Multi-role RBAC system
- ✅ JWT authentication
- ✅ Device-specific points
- ✅ Payment processing (Razorpay)
- ✅ Email/SMS notifications (infrastructure)
- ✅ Certificates & compliance
- ✅ Promo codes & referrals
- ✅ Driver & admin dashboards
- ✅ 80% platform complete

---

## What I Learned

- Designing a RESTful API with FastAPI, Pydantic v2 validation, and SQLAlchemy 2.x ORM
- Managing cross-device state consistency: migrating from localStorage-only overrides to a proper `PATCH` endpoint that commits to the database
- Writing safe database migrations without Alembic: startup-time `ALTER TABLE` with `try/except` for columns added after initial deploy
- Phone number normalisation across Indian formats (`+91`, `091`, bare 10-digit)
- Migrating from SQLite to Render-managed PostgreSQL using `DATABASE_URL` environment variable switching with zero frontend changes
- Deploying a decoupled frontend/backend across two cloud platforms and wiring them together via CORS and environment-aware configuration
- Producing RFC 4180-compliant CSV with a UTF-8 BOM for compatibility with both Excel and Google Sheets

---

## Author

**Niharika Modi**
[LinkedIn](https://www.linkedin.com/in/niharika-modi-6a293931b/) · [GitHub](https://github.com/ModiNiharika) 

---

<div align="center">

*Built with FastAPI, PostgreSQL, and plain HTML/CSS/JS — no frontend framework.*

⭐ Star this repo if you found it useful!

</div>
