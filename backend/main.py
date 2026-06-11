import os
import traceback
from fastapi import FastAPI, Depends, HTTPException, Query, Header, Request
from fastapi.responses import JSONResponse
from typing import Optional
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import text, func
from fastapi.middleware.cors import CORSMiddleware

import models
import schemas
import auth_service
from notification_service import NotificationService, on_item_recycled
from certificate_service import CertificateService
from promo_service import PromoService
from referral_service import ReferralService
from database import engine, SessionLocal

models.Base.metadata.create_all(bind=engine)

# Startup migrations — add columns and indexes introduced after initial deploy.
# try/except swallows "already exists" errors so every restart is safe.
with engine.connect() as _conn:
    for _stmt in [
        "ALTER TABLE pickup_requests ADD COLUMN preferred_date VARCHAR",
        "ALTER TABLE pickup_requests ADD COLUMN time_slot VARCHAR",
        "ALTER TABLE pickup_requests ADD COLUMN recurring_plan VARCHAR DEFAULT 'One Time'",
        "ALTER TABLE pickup_requests ADD COLUMN is_rescheduled BOOLEAN DEFAULT FALSE",
        "ALTER TABLE pickup_requests ADD COLUMN cancellation_reason TEXT",
        "ALTER TABLE pickup_requests ADD COLUMN submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP",
        "ALTER TABLE pickup_requests ADD COLUMN sub_category VARCHAR",
        "ALTER TABLE pickup_requests ADD COLUMN actual_quantity_collected INTEGER",
        "ALTER TABLE pickup_requests ADD COLUMN assigned_driver_id INTEGER",
        "ALTER TABLE pickup_requests ADD COLUMN assigned_collection_point_id INTEGER",
        "ALTER TABLE pickup_requests ADD COLUMN estimated_weight_kg FLOAT",
        "ALTER TABLE pickup_requests ADD COLUMN material_breakdown JSON",
        "ALTER TABLE pickup_requests ADD COLUMN data_wipe_certificate_url VARCHAR",
        "ALTER TABLE pickup_requests ADD COLUMN driver_photos JSON",
        "ALTER TABLE pickup_requests ADD COLUMN disposal_date TIMESTAMP",
        "ALTER TABLE pickup_requests ADD COLUMN recycled_at TIMESTAMP",
        "ALTER TABLE pickup_requests ADD COLUMN collection_point_notes TEXT",
        "ALTER TABLE pickup_requests ADD COLUMN promo_code_applied VARCHAR",
        "ALTER TABLE pickup_requests ADD COLUMN bonus_points_earned INTEGER DEFAULT 0",
        "ALTER TABLE pickup_requests ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP",
        "ALTER TABLE pickup_requests ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP",
        "CREATE INDEX IF NOT EXISTS idx_pr_user_id ON pickup_requests (user_id)",
        "CREATE INDEX IF NOT EXISTS idx_pr_status  ON pickup_requests (status)",
        "ALTER TABLE users ADD COLUMN email VARCHAR",
        "ALTER TABLE users ADD COLUMN password_hash VARCHAR",
        "ALTER TABLE users ADD COLUMN referral_code VARCHAR",
        "ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'customer'",
        "ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE",
        # Convert existing INTEGER column to BOOLEAN in PostgreSQL (safely ignored in SQLite)
        "ALTER TABLE users ALTER COLUMN is_verified TYPE BOOLEAN USING (is_verified::BOOLEAN)",
        "ALTER TABLE users ADD COLUMN notification_preferences JSON DEFAULT '{}'::json",
        # Fix existing text columns that should be JSON in PostgreSQL
        "ALTER TABLE users ALTER COLUMN notification_preferences TYPE JSON USING (notification_preferences::JSON)",
        # PromoCode columns
        "ALTER TABLE promo_codes ADD COLUMN uses_remaining INTEGER DEFAULT 0",
        "ALTER TABLE users ADD COLUMN account_status VARCHAR DEFAULT 'active'",
        "ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP",
        "ALTER TABLE users ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP",
        "ALTER TABLE promo_codes ADD COLUMN min_points_required INTEGER DEFAULT 0",
        "ALTER TABLE promo_codes ADD COLUMN expiry_date TIMESTAMP",
        "ALTER TABLE promo_codes ADD COLUMN uses_remaining INTEGER DEFAULT 0",
        "ALTER TABLE promo_codes ADD COLUMN min_points_required INTEGER DEFAULT 0",
        "ALTER TABLE promo_codes ADD COLUMN is_single_use BOOLEAN DEFAULT FALSE",
        # UserReferral columns
        "ALTER TABLE user_referrals ADD COLUMN completed_at TIMESTAMP",
        # Notification columns
        "ALTER TABLE notifications ADD COLUMN message TEXT",
        # Lowercase role columns for existing databases
        "UPDATE users SET role = LOWER(role) WHERE role IS NOT NULL",
    ]:
        try:
            _conn.execute(text(_stmt))
            _conn.commit()
            print(f"Startup migration SUCCESS: {_stmt}")
        except Exception as e:
            _conn.rollback()
            error_msg = str(e).lower()
            if "duplicate column" in error_msg or "already exists" in error_msg:
                pass  # Idempotency achieved, column exists
            else:
                print(f"Startup migration warning: {_stmt} - {e}")

app = FastAPI(title="E-Waste Platform API")

# Seed predefined promo codes on startup
def _seed_promo_codes():
    from datetime import datetime, timedelta
    db = SessionLocal()
    try:
        predefined = [
            {"code": "WELCOME50", "description": "Welcome bonus — 50 extra points on first pickup", "discount_percent": 0, "discount_rupees": 0, "value": 50.0, "type": "discount_points", "max_uses": 1000},
            {"code": "REFER10", "description": "Referral signup bonus", "discount_percent": 10, "discount_rupees": 0, "value": 10.0, "type": "discount_percent", "max_uses": 5000},
            {"code": "EARTH50", "description": "Earth Day special — 50 rupees off", "discount_percent": 0, "discount_rupees": 50, "value": 50.0, "type": "cashback", "max_uses": 500},
            {"code": "BULK20", "description": "Bulk pickup — 20% discount on 3+ items", "discount_percent": 20, "discount_rupees": 0, "value": 20.0, "type": "discount_percent", "max_uses": 200},
            {"code": "CHAKRA50", "description": "Chakra platform launch — 50 bonus points", "discount_percent": 0, "discount_rupees": 0, "value": 50.0, "type": "discount_points", "max_uses": 10000},
        ]
        for p in predefined:
            exists = db.query(models.PromoCode).filter(models.PromoCode.code == p["code"]).first()
            if not exists:
                promo = models.PromoCode(
                    code=p["code"],
                    description=p["description"],
                    discount_percent=p["discount_percent"],
                    discount_rupees=p["discount_rupees"],
                    value=p["value"],
                    type=p["type"],
                    max_uses=p["max_uses"],
                    current_uses=0,
                    uses_remaining=p["max_uses"],
                    is_active=True,
                    expiry_date=datetime.utcnow() + timedelta(days=365),
                )
                db.add(promo)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"Promo seed failed: {e}")
    finally:
        db.close()

_seed_promo_codes()

_ALLOWED_ORIGINS = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "https://e-waste-pickup-platform-j428.onrender.com",
    "https://e-waste-pickup-platform.vercel.app",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Log the full traceback for debugging on Render
    traceback.print_exc()
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Database schema might be out of sync.", "error": str(exc)},
        headers={"Access-Control-Allow-Origin": "*"}
    )

# ─── Admin authentication ─────────────────────────────────────────────────────
# Set ADMIN_TOKEN as an environment variable on Render.
# Falls back to the demo code so the app works out-of-the-box locally.
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "ECO-ADMIN-2024")

def verify_admin_token(x_admin_token: str = Header(None)):
    """FastAPI dependency — rejects requests without a valid X-Admin-Token header."""
    if not x_admin_token or x_admin_token != ADMIN_TOKEN:
        raise HTTPException(
            status_code=401,
            detail="Unauthorized. Valid X-Admin-Token header required.",
        )

# ─── DB session ───────────────────────────────────────────────────────────────

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

REWARD_POINTS = {
    "Mobile": 200,
    "Laptop": 500,
    "Accessories": 50,
    "Large Appliances": 1000,
}

SUB_CATEGORY_POINTS = {
    "Refrigerator": 1200,
    "AC": 1100,
    "Washing Machine": 1050,
    "Microwave": 800,
    "TV": 900,
    "Dishwasher": 950,
}

def get_points_for_category(category: str, sub_category: str | None = None) -> int:
    if category == "Large Appliances" and sub_category and sub_category in SUB_CATEGORY_POINTS:
        return SUB_CATEGORY_POINTS[sub_category]
    return REWARD_POINTS.get(category, 0)

CATEGORY_WEIGHTS_KG = {
    "Mobile": 0.2,
    "Laptop": 2.5,
    "Accessories": 0.5,
    "Large Appliances": 15.0,
}

def normalize_phone(raw: str) -> str:
    phone = raw.strip().lstrip("+")
    if len(phone) > 10 and phone.startswith("91"):
        phone = phone[2:]
    if len(phone) == 11 and phone.startswith("0"):
        phone = phone[1:]
    return phone


# ─── PUBLIC ENDPOINTS ─────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok"}


# ─── AUTH ENDPOINTS ───────────────────────────────────────────────────────────

@app.get("/api/users/check")
def check_user(phone: str, db: Session = Depends(get_db)):
    clean_phone = normalize_phone(phone)
    existing = db.query(models.User).filter(models.User.phone_number == clean_phone).first()
    return {"exists": existing is not None}

@app.post("/api/auth/register", response_model=schemas.UserResponse)
def register(data: schemas.UserRegister, db: Session = Depends(get_db)):
    """Register a new user or get existing user by phone number"""
    clean_phone = normalize_phone(data.phone_number)

    # Check if user exists
    existing = db.query(models.User).filter(models.User.phone_number == clean_phone).first()
    if existing:
        return existing

    role_str = data.role.value if hasattr(data.role, 'value') else data.role
    if role_str == "admin":
        raise HTTPException(status_code=403, detail="Admin accounts cannot be registered through this flow.")
        
    if role_str == "collection_point":
        if not data.facility_name or not data.facility_name.strip():
            raise HTTPException(status_code=400, detail="Facility name is required for Collection Point accounts.")
        
        existing_facility = db.query(models.CollectionPointProfile).filter(
            func.lower(models.CollectionPointProfile.organization_name) == data.facility_name.strip().lower()
        ).first()
        
        if existing_facility:
            raise HTTPException(status_code=400, detail="Facility name is already registered.")

    status = "pending" if role_str in ["driver", "collection_point"] else "active"

    # Create new user
    new_user = models.User(
        full_name=data.full_name,
        phone_number=clean_phone,
        email=data.email,
        role=role_str,
        account_status=status,
        is_verified=True  # Phone-based registration is auto-verified
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    if role_str == "collection_point":
        new_profile = models.CollectionPointProfile(
            user_id=new_user.id,
            organization_name=data.facility_name.strip(),
            phone_number=clean_phone
        )
        db.add(new_profile)
        db.commit()

    return new_user


@app.post("/api/auth/login", response_model=dict)
def login(data: schemas.UserLogin, db: Session = Depends(get_db)):
    """Login with phone number and get JWT token"""
    clean_phone = normalize_phone(data.phone_number)

    user = db.query(models.User).filter(models.User.phone_number == clean_phone).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found. Please register first.")

    if user.role in ["driver", "collection_point"]:
        status = getattr(user, 'account_status', 'active')
        if status == "rejected":
            raise HTTPException(status_code=403, detail="Your account application was rejected.")

    # Generate JWT token — handle both enum and plain string role values
    role_val = user.role.value if hasattr(user.role, 'value') else (user.role or 'customer')
    token = auth_service.create_access_token(
        user_id=user.id,
        phone_number=user.phone_number,
        role_str=role_val
    )

    facility_name = None
    if role_val == "collection_point":
        cp = db.query(models.CollectionPointProfile).filter(models.CollectionPointProfile.user_id == user.id).first()
        if cp:
            facility_name = cp.organization_name

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "phone_number": user.phone_number,
            "role": role_val,
            "total_points": user.total_points or 0,
            "account_status": getattr(user, 'account_status', 'active'),
            "facility_name": facility_name
        }
    }


@app.get("/api/auth/me", response_model=schemas.UserResponse)
def get_current_user(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Get current user profile from JWT token"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")

    token = authorization.split(" ")[1]
    payload = auth_service.verify_token(token)

    user = db.query(models.User).filter(models.User.id == payload["user_id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user


@app.put("/api/auth/me", response_model=schemas.UserResponse)
def update_profile(
    data: schemas.UserUpdate,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Update user profile"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")

    token = authorization.split(" ")[1]
    payload = auth_service.verify_token(token)

    user = db.query(models.User).filter(models.User.id == payload["user_id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Update fields
    if data.full_name:
        user.full_name = data.full_name
    if data.email:
        user.email = data.email
    notif_prefs = getattr(data, 'notification_preferences', None)
    if notif_prefs:
        import json as _json
        user.notification_preferences = _json.dumps(notif_prefs) if isinstance(notif_prefs, dict) else notif_prefs

    db.commit()
    db.refresh(user)
    return user


@app.post("/api/requests", response_model=schemas.PickupRequestResponse)
def create_pickup_request(
    request_data: schemas.PickupRequestCreate,
    db: Session = Depends(get_db),
):
    clean_phone = normalize_phone(request_data.phone_number)

    user = db.query(models.User).filter(models.User.phone_number == clean_phone).first()
    if not user:
        user = models.User(
            full_name=request_data.full_name.strip(),
            phone_number=clean_phone,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        if request_data.full_name.strip() and user.full_name != request_data.full_name.strip():
            user.full_name = request_data.full_name.strip()
            db.commit()

    points_per_item = get_points_for_category(request_data.category, request_data.sub_category)
    total_estimated = points_per_item * request_data.estimated_quantity

    new_request = models.PickupRequest(
        user_id=user.id,
        address=request_data.address,
        category=request_data.category,
        sub_category=request_data.sub_category,
        estimated_quantity=request_data.estimated_quantity,
        estimated_points=total_estimated,
        preferred_date=request_data.preferred_date,
        time_slot=request_data.time_slot,
        recurring_plan=request_data.recurring_plan,
        status="Pending",
    )
    db.add(new_request)
    
    if request_data.rescheduled_from_id:
        old_req = db.query(models.PickupRequest).filter(
            models.PickupRequest.id == request_data.rescheduled_from_id,
            models.PickupRequest.user_id == user.id
        ).first()
        if old_req and old_req.status == "Cancelled":
            old_req.is_rescheduled = True
            
    db.commit()
    db.refresh(new_request)

    return new_request


@app.get("/api/requests/track", response_model=schemas.TrackingResponse)
def track_requests(
    phone: str = Query(..., min_length=10),
    db: Session = Depends(get_db),
):
    normalized = normalize_phone(phone)

    user = (
        db.query(models.User)
        .filter(models.User.phone_number == normalized)
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=404,
            detail=f"No account found for phone number '{normalized}'.",
        )

    requests = (
        db.query(models.PickupRequest)
        .filter(models.PickupRequest.user_id == user.id)
        .order_by(models.PickupRequest.id.desc())
        .all()
    )

    # Just return the user's persisted total_points
    total_points = user.total_points

    return schemas.TrackingResponse(
        user=schemas.TrackingUser(
            full_name=user.full_name,
            total_points=total_points,
        ),
        requests=requests,
    )


@app.get("/api/requests/{req_id}", response_model=schemas.PickupRequestResponse)
def get_single_request(req_id: int, db: Session = Depends(get_db)):
    """Return a single request by ID — used by the track-by-ID search."""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail=f"Request #{req_id} not found.")
    return req


@app.post("/api/requests/{req_id}/cancel")
def cancel_request(
    req_id: int,
    payload: schemas.CancelRequestPayload,
    db: Session = Depends(get_db),
):
    """User-facing cancel — verifies ownership via phone_number, only Pending → Cancelled."""
    clean_phone = normalize_phone(payload.phone_number)
    user = db.query(models.User).filter(models.User.phone_number == clean_phone).first()
    if not user:
        raise HTTPException(status_code=403, detail="Phone number does not match any account.")

    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail=f"Request #{req_id} not found.")
    if req.user_id != user.id:
        raise HTTPException(status_code=403, detail="You do not have permission to cancel this request.")
    if req.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="Only Pending requests can be cancelled by users.",
        )
    req.status = "Cancelled"
    if payload.reason:
        req.cancellation_reason = payload.reason
    db.commit()
    return {"id": req.id, "status": req.status}


@app.put("/api/requests/{req_id}", response_model=schemas.PickupRequestResponse)
def update_request(
    req_id: int,
    update_data: schemas.PickupRequestUpdate,
    db: Session = Depends(get_db),
):
    """User-facing update — verifies ownership via phone_number, only allows editing Pending requests."""
    clean_phone = normalize_phone(update_data.phone_number)
    user = db.query(models.User).filter(models.User.phone_number == clean_phone).first()
    if not user:
        raise HTTPException(status_code=403, detail="Phone number does not match any account.")

    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail=f"Request #{req_id} not found.")
    if req.user_id != user.id:
        raise HTTPException(status_code=403, detail="You do not have permission to edit this request.")
    if req.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="Only Pending requests can be edited."
        )

    points_per_item = get_points_for_category(update_data.category, getattr(update_data, 'sub_category', None))
    total_estimated = points_per_item * update_data.estimated_quantity

    req.address = update_data.address
    req.category = update_data.category
    req.estimated_quantity = update_data.estimated_quantity
    req.preferred_date = update_data.preferred_date
    req.time_slot = update_data.time_slot
    req.recurring_plan = update_data.recurring_plan
    req.estimated_points = total_estimated

    db.commit()
    db.refresh(req)
    return req

@app.patch("/api/requests/{req_id}/reschedule", response_model=schemas.PickupRequestResponse)
def reschedule_request(
    req_id: int,
    payload: schemas.RescheduleRequestPayload,
    db: Session = Depends(get_db),
):
    """Reschedule an active request exactly once."""
    clean_phone = normalize_phone(payload.phone_number)
    user = db.query(models.User).filter(models.User.phone_number == clean_phone).first()
    if not user:
        raise HTTPException(status_code=403, detail="Phone number does not match any account.")

    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail=f"Request #{req_id} not found.")
    if req.user_id != user.id:
        raise HTTPException(status_code=403, detail="You do not have permission to edit this request.")
    
    if req.status in ["Completed", "Cancelled"]:
        raise HTTPException(status_code=400, detail="Cannot reschedule a Completed or Cancelled request.")
        
    if req.is_rescheduled:
        raise HTTPException(status_code=400, detail="This request has already been rescheduled once. Please cancel and create a new request if needed.")

    req.preferred_date = payload.preferred_date
    req.time_slot = payload.time_slot
    req.is_rescheduled = True

    db.commit()
    db.refresh(req)
    return req


@app.get("/api/stats")
def get_platform_stats(db: Session = Depends(get_db)):
    """Public endpoint — returns real aggregate counts for the landing page."""
    total_users = db.query(func.count(models.User.id)).scalar() or 0
    completed = (
        db.query(models.PickupRequest)
        .filter(models.PickupRequest.status.in_(["Completed", "Recycled"]))
        .all()
    )
    total_pickups = len(completed)
    total_ewaste_kg = sum(
        (r.estimated_weight_kg or CATEGORY_WEIGHTS_KG.get(r.category, 1.0) * (r.estimated_quantity or 1))
        for r in completed
    )
    return {
        "total_pickups": total_pickups,
        "total_users": total_users,
        "total_ewaste_kg": round(total_ewaste_kg, 1),
    }


@app.get("/api/user/stats")
def get_user_stats(phone: str, db: Session = Depends(get_db)):
    """User-specific stats endpoint for the dashboard."""
    try:
        normalized = normalize_phone(phone)
        user = db.query(models.User).filter(models.User.phone_number == normalized).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        all_requests = (
            db.query(models.PickupRequest)
            .filter(models.PickupRequest.user_id == user.id)
            .all()
        )
        completed = [
            r for r in all_requests
            if str(r.status).lower() in ("completed", "recycled", "requeststatus.completed")
        ]
        total_pickups = len(completed)
        total_weight = sum(
            (r.estimated_weight_kg or CATEGORY_WEIGHTS_KG.get(r.category, 0.0) * (r.estimated_quantity or 1))
            for r in completed
        )

        return {
            "pickups": total_pickups,
            "rewards": user.total_points or 0,
            "weight": round(total_weight, 2),
        }
    except HTTPException:
        raise
    except Exception as e:
        return {"pickups": 0, "rewards": 0, "weight": 0.0}



# ─── ADMIN ENDPOINTS (require X-Admin-Token header) ───────────────────────────

@app.patch(
    "/api/requests/{req_id}/status",
    dependencies=[Depends(verify_admin_token)],
)
def update_request_status(
    req_id: int,
    update: schemas.StatusUpdate,
    db: Session = Depends(get_db),
):
    """Update request status and create milestone for tracking"""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail=f"Request #{req_id} not found.")

    # Update status and assignments
    req.status = update.status
    if update.assigned_driver_id is not None:
        req.assigned_driver_id = update.assigned_driver_id
    if update.assigned_collection_point_id is not None:
        req.assigned_collection_point_id = update.assigned_collection_point_id

    # Create milestone for this status change
    milestone = models.PickupMilestone(
        request_id=req.id,
        status=update.status.lower().replace(" ", "_"),
        location=None,
        notes=f"Status updated to {update.status}"
    )
    db.add(milestone)

    # If completed or recycled, mark the timestamp and award points once
    if update.status.lower() in ["completed", "recycled"]:
        from datetime import datetime
        if not req.recycled_at:
            req.recycled_at = datetime.utcnow()
            if req.owner:
                req.owner.total_points = (req.owner.total_points or 0) + (req.estimated_points or 0)

    db.commit()
    db.refresh(req)

    return {"id": req.id, "status": req.status}


@app.get("/api/requests/{req_id}/journey", response_model=schemas.JourneyResponse)
def get_request_journey(req_id: int, db: Session = Depends(get_db)):
    """Get full journey/milestones for a pickup request"""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail=f"Request #{req_id} not found.")

    milestones = db.query(models.PickupMilestone).filter(
        models.PickupMilestone.request_id == req_id
    ).order_by(models.PickupMilestone.timestamp).all()

    return schemas.JourneyResponse(
        request_id=req.id,
        milestones=milestones,
        current_status=req.status,
        estimated_recycled_date=req.recycled_at
    )


# ─── PAYMENT ENDPOINTS ───────────────────────────────────────────────────

@app.post("/api/payments/create-order")
def create_payment_order(user_id: int, points: int, db: Session = Depends(get_db)):
    """Create Razorpay order for points redemption. 100 points = ₹10"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user or user.total_points < points:
        raise HTTPException(status_code=400, detail="Insufficient points")

    amount_rupees = (points / 100) * 10
    amount_paise = int(amount_rupees * 100)

    # Mock Razorpay order (in production, use actual Razorpay SDK)
    import uuid
    order_id = f"order_{uuid.uuid4().hex[:12]}"

    payment = models.Payment(
        user_id=user_id,
        amount_inr=amount_rupees,
        meta_data={"points_redeemed": points},
        type="cashback",
        razorpay_order_id=order_id,
        status="pending"
    )
    db.add(payment)
    db.commit()

    return {"order_id": order_id, "amount": amount_paise, "currency": "INR"}


@app.post("/api/payments/verify")
def verify_payment(order_id: str, user_id: int, db: Session = Depends(get_db)):
    """Verify payment and credit user"""
    payment = db.query(models.Payment).filter(
        models.Payment.razorpay_order_id == order_id
    ).first()

    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    from datetime import datetime
    payment.status = "completed"
    payment.completed_at = datetime.utcnow()

    user = db.query(models.User).filter(models.User.id == user_id).first()
    points_redeemed = payment.meta_data.get("points_redeemed", 0) if payment.meta_data else 0
    user.total_points -= points_redeemed

    db.commit()
    return {"status": "success", "amount": payment.amount_inr}


@app.get("/api/users/me/payments")
def get_user_payments(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieve the payment / points redemption history for the current user"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")

    token = authorization.split(" ")[1]
    payload = auth_service.verify_token(token)
    user_id = payload["user_id"]

    payments = (
        db.query(models.Payment)
        .filter(models.Payment.user_id == user_id, models.Payment.status == "completed")
        .order_by(models.Payment.completed_at.desc())
        .all()
    )

    return [
        {
            "id": p.id,
            "amount_inr": p.amount_inr,
            "type": p.type,
            "status": p.status,
            "completed_at": p.completed_at.isoformat() if p.completed_at else None,
            "points_redeemed": p.meta_data.get("points_redeemed", 0) if p.meta_data else 0
        }
        for p in payments
    ]


# ─── CERTIFICATE ENDPOINTS ───────────────────────────────────────────────────

@app.get("/api/requests/{req_id}/certificate")
def get_certificate(req_id: int, db: Session = Depends(get_db)):
    """Get or generate data-wipe certificate"""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    # Generate if not exists
    if not req.data_wipe_certificate_url:
        CertificateService.generate_certificate(req_id, db)

    cert = CertificateService.get_certificate(req_id, db)
    return cert or {"error": "Certificate not yet available"}


# ─── NOTIFICATION ENDPOINTS ───────────────────────────────────────────────────

@app.get("/api/notifications")
def get_notifications(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Get user's notifications"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")

    token = authorization.split(" ")[1]
    payload = auth_service.verify_token(token)

    notifications = db.query(models.Notification).filter(
        models.Notification.user_id == payload["user_id"]
    ).order_by(models.Notification.sent_at.desc()).limit(20).all()

    return [
        {
            "id": n.id,
            "type": n.type,
            "title": n.title or "",
            "message": n.message or n.body or "",
            "channel": n.channel,
            "is_read": n.is_read,
            "created_at": n.sent_at.isoformat() if n.sent_at else None,
            "related_request_id": n.related_request_id,
        }
        for n in notifications
    ]


@app.put("/api/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Mark notification as read"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")

    notification = db.query(models.Notification).filter(
        models.Notification.id == notification_id
    ).first()

    if notification:
        notification.is_read = True
        db.commit()

    return {"status": "success"}


# ─── PROMO CODE ENDPOINTS ───────────────────────────────────────────────────

@app.post("/api/promo-codes/validate")
def validate_promo_code(
    code: str,
    user_id: int,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Validate promo code before applying"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")

    result = PromoService.validate_code(code, user_id, db)
    return result


@app.post("/api/requests/{req_id}/apply-promo")
def apply_promo_code(
    req_id: int,
    code: str,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Apply promo code to pickup"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")

    result = PromoService.apply_code(req_id, code, db)
    return result


@app.post("/api/admin/promo-codes", dependencies=[Depends(verify_admin_token)])
def create_promo_code(
    code: str,
    description: str,
    discount_percent: int = 0,
    discount_rupees: int = 0,
    expiry_days: int = 30,
    max_uses: int = 100,
    db: Session = Depends(get_db)
):
    """Create promo code (admin only)"""
    promo = PromoService.create_admin_code(
        code=code,
        description=description,
        discount_percent=discount_percent,
        discount_rupees=discount_rupees,
        expiry_days=expiry_days,
        max_uses=max_uses,
        db=db
    )
    return {"status": "success", "code": code}


# ─── REFERRAL ENDPOINTS ───────────────────────────────────────────────────

@app.get("/api/users/me/referral-code")
def get_my_referral_code(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Get user's referral code and stats"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")

    token = authorization.split(" ")[1]
    payload = auth_service.verify_token(token)

    stats = ReferralService.get_referral_stats(payload["user_id"], db)
    return stats


@app.post("/api/referrals/track")
def track_referral(
    referrer_code: str,
    referee_phone: str,
    db: Session = Depends(get_db)
):
    """Track referral when new user signs up"""
    # Find referrer by code
    referrer = db.query(models.User).filter(
        models.User.referral_code == referrer_code
    ).first()

    if not referrer:
        return {"status": "invalid_code"}

    result = ReferralService.track_referral(referrer.id, referee_phone, db)
    return result


@app.get("/api/users/me/referrals")
def get_my_referrals(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Get all user's referrals"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")

    token = authorization.split(" ")[1]
    payload = auth_service.verify_token(token)

    referrals = db.query(models.UserReferral).filter(
        models.UserReferral.referrer_id == payload["user_id"]
    ).all()

    return [
        {
            "id": r.id,
            "referee_name": r.referred_user.full_name if r.referred_user else "Unknown",
            "status": r.status,
            "bonus_amount": r.bonus_points_awarded or 500,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "completed_at": r.completed_at.isoformat() if r.completed_at else None,
        }
        for r in referrals
    ]


@app.get("/admin/analytics", dependencies=[Depends(verify_admin_token)])
def get_admin_analytics(db: Session = Depends(get_db)):
    """Real-time stats for the admin dashboard."""
    total = db.query(func.count(models.PickupRequest.id)).scalar() or 0
    by_status = {}
    for row in db.query(models.PickupRequest.status, func.count(models.PickupRequest.id)).group_by(models.PickupRequest.status).all():
        by_status[row[0]] = row[1]

    by_category = {}
    for row in db.query(models.PickupRequest.category, func.count(models.PickupRequest.id)).group_by(models.PickupRequest.category).all():
        by_category[row[0]] = row[1]

    total_users = db.query(func.count(models.User.id)).scalar() or 0
    total_points = db.query(func.sum(models.User.total_points)).scalar() or 0

    active_statuses = ["Pending", "Accepted", "Scheduled", "In Transit", "Collected", "At Facility", "Processing"]
    active = sum(by_status.get(s, 0) for s in active_statuses)

    completed = by_status.get("Completed", 0) + by_status.get("Recycled", 0)
    cancelled = by_status.get("Cancelled", 0)
    recycled = by_status.get("Recycled", 0)

    return {
        "total_requests": total,
        "active_requests": active,
        "completed_requests": completed,
        "cancelled_requests": cancelled,
        "recycled_requests": recycled,
        "total_users": total_users,
        "total_points_distributed": total_points,
        "by_status": by_status,
        "by_category": by_category,
    }


@app.get("/admin/users", dependencies=[Depends(verify_admin_token)])
def get_all_users(db: Session = Depends(get_db)):
    """Return all users for admin user management."""
    users = db.query(models.User).order_by(models.User.id.desc()).all()
    facility_profiles = db.query(models.CollectionPointProfile).all()
    fac_map = {fp.user_id: fp.organization_name for fp in facility_profiles}

    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "phone_number": u.phone_number,
            "email": u.email,
            "role": u.role,
            "account_status": getattr(u, 'account_status', 'active'),
            "facility_name": fac_map.get(u.id) if u.role == "collection_point" else None,
            "total_points": u.total_points or 0,
            "is_verified": u.is_verified,
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "request_count": len(u.requests) if u.requests else 0,
        }
        for u in users
    ]


@app.patch("/admin/users/{user_id}/status", dependencies=[Depends(verify_admin_token)])
def update_user_account_status(user_id: int, status: str, db: Session = Depends(get_db)):
    """Update user account status (admin only)."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    valid_statuses = ["active", "pending", "rejected"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    user.account_status = status
    db.commit()
    return {"id": user_id, "account_status": status}


@app.patch("/admin/users/{user_id}", dependencies=[Depends(verify_admin_token)])
def update_user_role(user_id: int, role: str, db: Session = Depends(get_db)):
    """Update user role (admin only)."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    valid_roles = ["customer", "driver", "collection_point", "admin"]
    if role not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of: {valid_roles}")
    user.role = role
    db.commit()
    return {"id": user_id, "role": role}


@app.get("/admin/promo-codes", dependencies=[Depends(verify_admin_token)])
def list_promo_codes(db: Session = Depends(get_db)):
    """List all promo codes."""
    promos = db.query(models.PromoCode).order_by(models.PromoCode.id.desc()).all()
    return [
        {
            "id": p.id,
            "code": p.code,
            "description": p.description,
            "discount_percent": p.discount_percent or 0,
            "discount_rupees": p.discount_rupees or 0,
            "current_uses": p.current_uses or 0,
            "max_uses": p.max_uses,
            "is_active": p.is_active,
            "expiry_date": p.expiry_date.isoformat() if p.expiry_date else None,
        }
        for p in promos
    ]


@app.get(
    "/admin/requests",
    response_model=list[schemas.AdminPickupRequestResponse],
    dependencies=[Depends(verify_admin_token)],
)
def get_all_requests(db: Session = Depends(get_db)):
    requests = (
        db.query(models.PickupRequest)
        .options(joinedload(models.PickupRequest.owner))
        .order_by(models.PickupRequest.id.desc())
        .all()
    )
    return [
        schemas.AdminPickupRequestResponse(
            id=req.id,
            address=req.address,
            category=req.category,
            sub_category=getattr(req, 'sub_category', None),
            estimated_quantity=req.estimated_quantity,
            estimated_points=req.estimated_points,
            status=req.status,
            preferred_date=req.preferred_date,
            time_slot=req.time_slot,
            submitted_at=req.submitted_at,
            full_name=req.owner.full_name if req.owner else None,
            phone_number=req.owner.phone_number if req.owner else None,
            assigned_driver_id=req.assigned_driver_id,
            assigned_collection_point_id=req.assigned_collection_point_id,
        )
        for req in requests
    ]


@app.get("/admin/users/{user_id}/requests", dependencies=[Depends(verify_admin_token)])
def get_user_requests(user_id: int, db: Session = Depends(get_db)):
    """Return all pickup requests for a specific user (for admin support view)."""
    requests = (
        db.query(models.PickupRequest)
        .options(joinedload(models.PickupRequest.owner))
        .filter(models.PickupRequest.user_id == user_id)
        .order_by(models.PickupRequest.id.desc())
        .all()
    )
    return [
        {
            "id": req.id,
            "category": req.category,
            "sub_category": req.sub_category,
            "status": req.status,
            "estimated_points": req.estimated_points,
            "estimated_quantity": req.estimated_quantity,
            "preferred_date": req.preferred_date,
            "time_slot": req.time_slot,
            "address": req.address,
            "submitted_at": req.submitted_at.isoformat() if req.submitted_at else None,
        }
        for req in requests
    ]


from pydantic import BaseModel as _BaseModel

class _AdminReschedulePayload(_BaseModel):
    preferred_date: str
    time_slot: str


@app.patch("/admin/requests/{req_id}/reschedule", dependencies=[Depends(verify_admin_token)])
def admin_reschedule_request(req_id: int, payload: _AdminReschedulePayload, db: Session = Depends(get_db)):
    """Admin override to reschedule any active pickup (bypasses ownership and one-time limit)."""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail=f"Request #{req_id} not found.")
    if req.status in ["Completed", "Recycled", "Cancelled"]:
        raise HTTPException(status_code=400, detail="Cannot reschedule a completed or cancelled request.")
    req.preferred_date = payload.preferred_date
    req.time_slot = payload.time_slot
    db.commit()
    db.refresh(req)
    return {"id": req.id, "preferred_date": req.preferred_date, "time_slot": req.time_slot}
