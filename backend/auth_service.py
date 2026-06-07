import jwt
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, List
from functools import wraps
from fastapi import HTTPException, Depends, Header
from sqlalchemy.orm import Session
from models import User, UserRole
import os

# ============================================================================
# CONFIGURATION
# ============================================================================

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "chakra-secret-key-change-in-production")
ALGORITHM = "HS256"
TOKEN_EXPIRY_HOURS = 24

# ============================================================================
# PASSWORD HASHING
# ============================================================================

def hash_password(password: str) -> str:
    """Hash password using PBKDF2"""
    salt = secrets.token_hex(16)
    pwd_hash = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        bytes.fromhex(salt),
        100000
    )
    return f"{salt}${pwd_hash.hex()}"

def verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash"""
    try:
        salt, pwd_hash = password_hash.split('$')
        computed_hash = hashlib.pbkdf2_hmac(
            'sha256',
            password.encode('utf-8'),
            bytes.fromhex(salt),
            100000
        )
        return computed_hash.hex() == pwd_hash
    except:
        return False

# ============================================================================
# JWT TOKEN MANAGEMENT
# ============================================================================

def create_access_token(user_id: int, phone_number: str, role: UserRole = None, role_str: str = None) -> str:
    """Create JWT access token. Accepts either role (UserRole enum) or role_str (str)."""
    if role_str is None:
        # Fallback: extract from enum
        role_str = role.value if hasattr(role, 'value') else str(role or 'customer')
    payload = {
        "user_id": user_id,
        "phone_number": phone_number,
        "role": role_str,
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRY_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return token

def verify_token(token: str) -> Dict:
    """Verify and decode JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_current_user(authorization: Optional[str] = Header(None), db: Session = None) -> User:
    """Dependency to get current user from token"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")

    token = authorization.split(" ")[1]
    payload = verify_token(token)

    if not db:
        raise HTTPException(status_code=500, detail="Database connection error")

    user = db.query(User).filter(User.id == payload["user_id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user

# ============================================================================
# ROLE-BASED ACCESS CONTROL (RBAC)
# ============================================================================

# Define permissions for each role
ROLE_PERMISSIONS = {
    UserRole.CUSTOMER: [
        "view_own_pickups",
        "create_pickup",
        "update_own_pickup",
        "cancel_own_pickup",
        "view_own_rewards",
        "redeem_rewards",
        "view_own_profile",
        "update_own_profile",
        "apply_promo_code",
    ],
    UserRole.DRIVER: [
        "view_assigned_jobs",
        "accept_job",
        "update_location",
        "upload_photos",
        "complete_pickup",
        "view_own_profile",
        "update_own_profile",
        "view_own_earnings",
    ],
    UserRole.COLLECTION_POINT: [
        "view_incoming_items",
        "log_receipt",
        "log_disposal",
        "manage_inventory",
        "view_facility_stats",
        "view_own_profile",
        "update_facility_info",
        "generate_disposal_reports",
    ],
    UserRole.ADMIN: [
        "view_all_users",
        "manage_users",
        "view_all_pickups",
        "update_any_pickup",
        "manage_drivers",
        "manage_collection_points",
        "view_analytics",
        "manage_promo_codes",
        "manage_notifications",
        "audit_log",
    ]
}

def has_permission(user: User, permission: str) -> bool:
    """Check if user has a specific permission"""
    permissions = ROLE_PERMISSIONS.get(user.role, [])
    return permission in permissions

def require_permission(permission: str):
    """Decorator to require a specific permission"""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, current_user: User, **kwargs):
            if not has_permission(current_user, permission):
                raise HTTPException(
                    status_code=403,
                    detail=f"Permission denied: {permission}"
                )
            return await func(*args, current_user=current_user, **kwargs)
        return wrapper
    return decorator

def require_role(*roles: UserRole):
    """Decorator to require specific roles"""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, current_user: User, **kwargs):
            if current_user.role not in roles:
                raise HTTPException(
                    status_code=403,
                    detail=f"Access denied: requires one of {[r.value for r in roles]}"
                )
            return await func(*args, current_user=current_user, **kwargs)
        return wrapper
    return decorator

# ============================================================================
# PHONE NUMBER NORMALIZATION
# ============================================================================

def normalize_phone_number(phone: str) -> str:
    """Normalize phone number to 10 digits"""
    # Remove all non-digits
    digits_only = ''.join(filter(str.isdigit, phone))

    # If it's 12 digits starting with 91 (India code), remove country code
    if len(digits_only) == 12 and digits_only.startswith('91'):
        digits_only = digits_only[2:]

    # Ensure it's exactly 10 digits
    if len(digits_only) != 10:
        raise ValueError(f"Invalid phone number: {phone}")

    return digits_only

# ============================================================================
# POINTS CALCULATION
# ============================================================================

CHAKRA_POINTS_TABLE = {
    'Mobile': 200,
    'Laptop': 500,
    'Accessories': 50,
    'Large Appliances': 1000,
}

SPECIAL_APPLIANCES = {
    'Refrigerator': 1200,
    'AC': 1100,
    'Washing Machine': 1050,
    'Microwave': 800,
    'TV': 900,
    'Dishwasher': 950,
}

def calculate_points(category: str, sub_category: Optional[str] = None, quantity: int = 1) -> int:
    """Calculate points based on device type and quantity"""
    base_points = CHAKRA_POINTS_TABLE.get(category, 0)

    # Check if it's a special appliance with higher points
    if category == 'Large Appliances' and sub_category in SPECIAL_APPLIANCES:
        base_points = SPECIAL_APPLIANCES[sub_category]

    return base_points * quantity

# ============================================================================
# CARBON SAVINGS CALCULATION
# ============================================================================

# Approximate CO2 saved per device (kg)
CARBON_SAVINGS_TABLE = {
    'Mobile': 0.05,
    'Laptop': 0.50,
    'Accessories': 0.01,
    'Large Appliances': 2.5,  # Average
    'Refrigerator': 3.0,
    'AC': 4.0,
    'Washing Machine': 3.5,
}

def calculate_carbon_saved(category: str, sub_category: Optional[str] = None, quantity: int = 1) -> float:
    """Calculate CO2 saved based on device type"""
    if category == 'Large Appliances' and sub_category in CARBON_SAVINGS_TABLE:
        saved = CARBON_SAVINGS_TABLE[sub_category]
    else:
        saved = CARBON_SAVINGS_TABLE.get(category, 0)

    return saved * quantity

# ============================================================================
# NOTIFICATION HELPERS
# ============================================================================

def should_notify_user(user: User, notification_type: str, channel: str) -> bool:
    """Check if user wants to receive this notification"""
    prefs = user.notification_preferences or {}

    # Always notify in-app
    if channel == "in_app":
        return True

    # Check channel preference
    return prefs.get(channel, True)

# ============================================================================
# REFERRAL HELPERS
# ============================================================================

def generate_referral_code(user_id: int) -> str:
    """Generate unique referral code"""
    code = f"CHAKRA{user_id}{secrets.token_hex(4).upper()}"
    return code

def get_referral_bonus() -> int:
    """Get points bonus for referral"""
    return 100  # 100 points for each referral
