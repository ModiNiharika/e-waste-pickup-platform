<div align="center">

# ♻️ Chakra — E-Waste Recycling Platform

**Full-stack platform for doorstep e-waste pickup, real-time tracking, device-specific rewards, secure data destruction, and environmental impact reporting.**

[![API Docs](https://img.shields.io/badge/API%20Docs-Swagger-green?style=for-the-badge&logo=fastapi)](https://e-waste-pickup-platform-j428.onrender.com/docs)
[![Backend](https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render)](https://e-waste-pickup-platform-j428.onrender.com)

</div>

---

## Overview

Chakra connects residents with an e-waste pickup service through a clean, mobile-friendly web interface. Users register via phone number, schedule a free pickup from their doorstep, track the request status in real time, and earn reward points when their items are collected. A separate admin dashboard gives operators full lifecycle control — accepting, scheduling, completing, or cancelling requests — with changes reflected immediately on every connected device.

Built as a solo full-stack project to demonstrate end-to-end product development: REST API design, relational database modeling, client-side state management, and production deployment across two cloud platforms.

---

## Live Demo

| Surface | URL |
|---|---|
| **API Swagger Docs** | [e-waste-pickup-platform-j428.onrender.com/docs](https://e-waste-pickup-platform-j428.onrender.com/docs) |

> [!WARNING]
> **Note on Render free tier:** The backend may take 30–60 seconds to respond on the first request after a period of inactivity. This is expected behavior on the free plan.

---

## Screenshots

### Home / Dashboard

![Dashboard](images/dashboard.png)

### Customer-dashboard

![Customer Dashboard](images/customer-dashboard.png)

### Schedule Pickup

![Schedule](images/schedule.png)

### Request Tracking

![Track](images/track.png)

### Facility-dashboard

![Facility Dashboard](images/facility-dashboard.png)

### Admin Dashboard

![Admin](images/admin.png)

### Facilility Analytics

![Facility Analytics](images/facility-analytics.png)

### Admin Analytics

![Admin Analytics](images/admin-analytics.png)

---

## Features

### Customer Dashboard
- **Multi-role Login** — Customer, Driver, Collection Point, Admin roles with role-based routing
- **Phone-based Authentication** — 10-digit phone with JWT tokens (24hr expiry) and bcrypt password hashing
- **Smart Pickup Scheduling** — Device categories (Mobile/Laptop/Accessories/Large Appliances/Special) with real-time points calculation
- **Sub-categories** — Refrigerator, AC, Washing Machine, Microwave, TV, Dishwasher
- **5-Step Journey Timeline** — Real-time tracking: Collected → In Transit → At Facility → Processing → Recycled
- **Points Calculation** — Device-specific points × quantity (Mobile: 200, Laptop: 500, Accessories: 50, Large: 1000)
- **Reward Redemption** — Cashback via Razorpay (100 points = ₹10)
- **Data-Wipe Certificates** — Auto-generated PDF with data destruction guarantee and verification URL
- **Referral System** — Share code via WhatsApp/Email, earn 500 pts per successful referral
- **Promo Codes** — Redeem campaign codes for bonus points
- **Recycling Impact** — CO₂ prevented, materials recovered, landfill diverted metrics

### Driver Dashboard
- **Job Queue** — Real-time list of assigned pickups with customer location
- **Job Management** — Accept jobs, view status, update location, call customer
- **Route Optimization** — Batch multiple pickups in one trip

### Admin Dashboard
- **Complete Request Lifecycle** — Accept → Schedule → Complete; Cancel at any stage
- **Advanced Search & Filter** — By Request ID, category, address, phone number, status, date range
- **Real-time Statistics** — Total, Active, Completed, Cancelled, Recycled counts
- **User Management** — View profiles, manage permissions, edit user details
- **CSV Export** — RFC 4180-compliant with UTF-8 BOM for Excel/Google Sheets
- **Pickup Analytics** — Request volume trends, category breakdown, points distribution
- **Promo Code Management** — Create campaign codes with flexible discounts and usage limits

### Payment & Monetization
- **Razorpay Integration** — Secure payment processing
- **Payment History** — Complete transaction log per user
- **Instant Cashback** — Points deducted immediately upon payment verification

### Notifications (Infrastructure Ready)
- **Email Notifications** — 5 templates: Pickup Scheduled, Driver Assigned, Item Collected, Item Recycled, Payment Received
- **SMS Support** — Critical updates via Twilio
- **Push Ready** — Firebase Cloud Messaging infrastructure configured

### Security & Compliance
- **JWT Authentication** — 24-hour token expiry, bcrypt password hashing
- **RBAC** — Role-based permissions per user type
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

Zero frontend build overhead — static files eliminate toolchain complexity and deploy instantly to any CDN.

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
│   ├── main.py                    # FastAPI app — 50+ endpoints
│   ├── models.py                  # SQLAlchemy tables (User, PickupRequest, Payment, etc.)
│   ├── schemas.py                 # Pydantic v2 validation schemas
│   ├── auth_service.py            # JWT, RBAC, permissions, points calculation
│   ├── notification_service.py    # Email/SMS/push templates
│   ├── certificate_service.py     # PDF cert generation
│   ├── promo_service.py           # Discount codes, campaign management
│   ├── referral_service.py        # Viral growth, referral tracking
│   ├── database.py                # Engine, session, DATABASE_URL from env
│   └── requirements.txt
│
└── frontend/
    ├── index.html                 # Customer dashboard with points display
    ├── login.html                 # Phone-based authentication
    ├── schedule.html              # Pickup form with device sub-categories
    ├── track.html                 # Journey timeline tracking
    ├── disposal.html              # How We Recycle page with process flow
    ├── journey.html               # Detailed pickup journey visualization
    ├── collection-point.html      # Collection point operator view
    ├── admin-login.html           # Admin authentication gate
    ├── admin.html                 # Admin dashboard with analytics
    ├── driver-dashboard.html      # Driver job queue
    ├── auth.js                    # JWT auth + multi-role routing
    ├── ux-helpers.js              # Notifications, validation, loading states
    ├── payment.js                 # Razorpay payment flow
    ├── referral.js                # Referral system UI
    ├── chakra-updates.js          # Profile dropdown, navbar utilities
    └── style.css                  # Design system (Chakra brand, dark theme)
```

---

## API Reference

### `POST /api/requests`
Create a new pickup request.

**Request body**
```json
{
  "full_name": "Jane Smith",
  "phone_number": "9876543210",
  "address": "Flat 1, Area XYZ, City: Hyderabad, Pincode: 500001",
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
  "category": "Mobile",
  "estimated_quantity": 2,
  "estimated_points": 400,
  "status": "Pending",
  "preferred_date": "2026-06-01",
  "time_slot": "Morning",
  "submitted_at": "2026-06-01T14:30:00"
}
```

---

### `GET /api/requests/track?phone={phone}`
Fetch all requests for a user by phone number.

**Response `200`**
```json
{
  "user": { "full_name": "Jane Smith", "total_points": 400 },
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

### 1. Start the backend

```bash
cd backend

python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt

uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API starts at `http://127.0.0.1:8000`.  
Interactive Swagger docs: `http://127.0.0.1:8000/docs`

**Database:** SQLite (`ewaste.db`) is created automatically on first run — no setup needed. Switch to PostgreSQL in production by setting `DATABASE_URL`.

> **Seed test users** (run once after first startup):
> ```bash
> python seed_personas.py
> ```
>
> Once seeded, you can log in to the frontend pages using the following test personas (using their phone number as authentication):
>
> | Role | Name | Phone Number | Points / Description |
> | :--- | :--- | :--- | :--- |
> | **Customer (Heavy)** | Niharika Sharma | `9999999999` | 3,350 pts (Pre-seeded history) |
> | **Customer (Medium)** | Priya Mehta | `9876543210` | 1,500 pts |
> | **Customer (Medium)** | Suresh Patil | `9123456789` | 1,500 pts |
> | **Customer (Light)** | Kavitha Nair | `7654321098` | 250 pts |
> | **Customer (New)** | Aditya Rao | `8765432109` | 0 pts |
> | **Driver 1** | Rajesh Kumar | `8888888888` | Vehicle: `KA05MN1234` |
> | **Driver 2** | Mohammed Ali | `8765432108` | Vehicle: `KA03TF5678` |
> | **Facility 1** | Amit Joshi | `7777777777` | GreenCycle Hub collection point |
> | **Facility 2** | Preethi Reddy | `7666666666` | EcoProcess Centre collection point |
> | **Super Admin** | Super Admin | `6666666666` | Admin dashboard access |
>
> *Note: For administrative API endpoints or direct admin updates, use the Admin Access Code: `ECO-ADMIN-2024`.*

### 2. Start the frontend

Keep the backend terminal running, open a new terminal:

**Option A — VS Code Live Server** *(recommended)*  
Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension → right-click `frontend/index.html` → **Open with Live Server**.

**Option B — Python HTTP server**
```bash
cd frontend
python -m http.server 5500
```

Open `http://localhost:5500` in your browser. The backend auto-detects `localhost`/`127.0.0.1` and sets `API_BASE` correctly — no manual config needed.

### 3. Run automated tests

You can run the test suite to verify the application is working correctly:

```bash
# From the root directory:

# Run unit tests (uses in-memory SQLite database)
python -m unittest tests/unit_test.py

# Run E2E integration tests (spins up a FastAPI TestClient)
python tests/e2e_test.py
```

### Environment Variables

The backend uses the following environment variables (which can be configured in a `backend/.env` file or in your production server environment):

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./ewaste.db` | Connection string for the database (SQLite locally, PostgreSQL in production). |
| `JWT_SECRET_KEY` | `chakra-secret-key-change-in-production` | Secret key used to sign JWT session tokens. |
| `ADMIN_TOKEN` | `ECO-ADMIN-2024` | Auth token required for admin dashboard operations. |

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

| Variable | Description |
|---|---|
| `DATABASE_URL` | Internal PostgreSQL URL from your Render DB |
| `PYTHON_VERSION` | `3.12.9` |
| `ADMIN_TOKEN` | Your chosen admin access token |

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
> **Render free tier cold starts:** The first request after ~15 minutes of inactivity takes 30–60 seconds. Subsequent requests are fast. Upgrade to a paid plan to eliminate cold starts.

---

## Roadmap

| Feature | Status | Timeline |
|---------|--------|----------|
| Real-time GPS tracking | Designed | Q3 2026 |
| In-app chatbot support | Ready | Q3 2026 |
| Video disposal transparency | Designed | Q3 2026 |
| Advanced analytics dashboard | Designed | Q3 2026 |
| Mobile app (React Native) | Planned | Q4 2026 |
| Merchant partnerships | Planned | Q4 2026 |

**Phase 3 Complete:**
- Multi-role RBAC system
- JWT authentication
- Device-specific points
- Payment processing (Razorpay)
- Email/SMS notifications (infrastructure)
- Certificates & compliance
- Promo codes & referrals
- Driver & admin dashboards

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

<div align="center">

*Built with FastAPI, PostgreSQL, and plain HTML/CSS/JS — no frontend framework.*

</div>
