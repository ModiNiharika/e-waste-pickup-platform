from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Boolean, Float, JSON, Enum, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base
import enum

# ============================================================================
# ENUMS
# ============================================================================

class UserRole(str, enum.Enum):
    CUSTOMER = "customer"
    DRIVER = "driver"
    COLLECTION_POINT = "collection_point"
    ADMIN = "admin"

class RequestStatus(str, enum.Enum):
    PENDING = "Pending"
    ACCEPTED = "Accepted"
    SCHEDULED = "Scheduled"
    IN_TRANSIT = "In Transit"
    COLLECTED = "Collected"
    AT_FACILITY = "At Facility"
    PROCESSING = "Processing"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"

class MilestoneStatus(str, enum.Enum):
    COLLECTED = "collected"
    IN_TRANSPORT = "in_transport"
    AT_FACILITY = "at_facility"
    PROCESSING = "processing"
    RECYCLED = "recycled"

# ============================================================================
# MAIN TABLES
# ============================================================================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=True, index=True)
    phone_number = Column(String, unique=True, index=True)
    email = Column(String, unique=True, nullable=True)
    password_hash = Column(String, nullable=True)  # For email/password login
    referral_code = Column(String, unique=True, index=True, nullable=True)
    total_points = Column(Integer, default=0)
    role = Column(String, default="customer", index=True)
    is_verified = Column(Boolean, default=False)
    account_status = Column(String, default="active")
    notification_preferences = Column(JSON, default={
        "email": True,
        "sms": False,
        "push": True
    })
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    requests = relationship("PickupRequest", foreign_keys="PickupRequest.user_id", back_populates="owner")
    driver_profile = relationship("DriverProfile", uselist=False, back_populates="user")
    collection_point = relationship("CollectionPointProfile", uselist=False, back_populates="user")
    payments = relationship("Payment", back_populates="user")
    notifications = relationship("Notification", back_populates="user")
    referrals_sent = relationship("UserReferral", foreign_keys="UserReferral.referrer_id", back_populates="referrer")
    referrals_received = relationship("UserReferral", foreign_keys="UserReferral.referred_user_id", back_populates="referred_user")

class PickupRequest(Base):
    __tablename__ = "pickup_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    address = Column(String)
    category = Column(String)  # Mobile, Laptop, Accessories, Large Appliances
    sub_category = Column(String, nullable=True)  # Refrigerator, AC, etc for appliances
    estimated_quantity = Column(Integer, default=1)
    estimated_points = Column(Integer, default=0)
    actual_quantity_collected = Column(Integer, nullable=True)
    status = Column(String, default="Pending", index=True)
    is_rescheduled = Column(Boolean, default=False)
    cancellation_reason = Column(String, nullable=True)
    preferred_date = Column(String, nullable=True)
    time_slot = Column(String, nullable=True)
    recurring_plan = Column(String, default="One Time", nullable=True)

    # Phase 1: Driver assignment
    assigned_driver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    assigned_collection_point_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Phase 2: Tracking & disposal
    estimated_weight_kg = Column(Float, nullable=True)
    material_breakdown = Column(JSON, nullable=True)  # {metals: 0.5, plastics: 0.2}
    data_wipe_certificate_url = Column(String, nullable=True)
    driver_photos = Column(JSON, default=[])
    disposal_date = Column(DateTime, nullable=True)
    recycled_at = Column(DateTime, nullable=True)
    collection_point_notes = Column(Text, nullable=True)

    # Phase 3: Monetization
    promo_code_applied = Column(String, nullable=True)
    bonus_points_earned = Column(Integer, default=0)

    submitted_at = Column(DateTime, server_default=func.now(), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    owner = relationship("User", foreign_keys=[user_id], back_populates="requests")
    milestones = relationship("PickupMilestone", back_populates="request")
    payments = relationship("Payment", back_populates="request")

class PickupMilestone(Base):
    __tablename__ = "pickup_milestones"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("pickup_requests.id"), index=True)
    status = Column(String, index=True)
    timestamp = Column(DateTime, server_default=func.now())
    location = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    meta_data = Column(JSON, default={})

    # Relationships
    request = relationship("PickupRequest", back_populates="milestones")

# ============================================================================
# ROLE-SPECIFIC PROFILES
# ============================================================================

class DriverProfile(Base):
    __tablename__ = "driver_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    vehicle_type = Column(String)  # car, truck, bike
    license_number = Column(String, unique=True)
    insurance_expiry = Column(String)
    is_approved = Column(Boolean, default=False)
    rating = Column(Float, default=0.0)  # 0-5
    completed_pickups = Column(Integer, default=0)
    total_weight_collected_kg = Column(Float, default=0.0)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="driver_profile")

class CollectionPointProfile(Base):
    __tablename__ = "collection_point_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    organization_name = Column(String)
    facility_type = Column(String)  # recycling_center, drop_point
    address = Column(Text)
    phone_number = Column(String)
    gst_number = Column(String, nullable=True)
    certifications = Column(JSON, default=[])  # ISO9001, E2V, etc
    inventory = Column(JSON, default={})  # Current stock by category
    total_items_processed = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="collection_point")

# ============================================================================
# MONETIZATION & REWARDS
# ============================================================================

class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    request_id = Column(Integer, ForeignKey("pickup_requests.id"), nullable=True)
    type = Column(String)  # cashback, value_payment, subscription
    amount_inr = Column(Float)
    currency = Column(String, default="INR")
    razorpay_payment_id = Column(String, unique=True, nullable=True)
    razorpay_order_id = Column(String, nullable=True)
    status = Column(String, default="pending")  # pending, success, failed, refunded
    meta_data = Column(JSON, default={})
    created_at = Column(DateTime, server_default=func.now())
    completed_at = Column(DateTime, nullable=True)

    # Relationships
    user = relationship("User", back_populates="payments")
    request = relationship("PickupRequest", back_populates="payments")

class PromoCode(Base):
    __tablename__ = "promo_codes"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True)
    type = Column(String, nullable=True)  # discount_points, cashback, referral_bonus
    value = Column(Float, nullable=True)  # Points or percentage
    max_uses = Column(Integer, nullable=True)  # Null = unlimited
    current_uses = Column(Integer, default=0)
    valid_from = Column(String, nullable=True)
    valid_until = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    
    # Missing fields accessed by PromoService
    description = Column(String, nullable=True)
    discount_percent = Column(Integer, default=0)
    discount_rupees = Column(Integer, default=0)
    expiry_date = Column(DateTime, nullable=True)
    uses_remaining = Column(Integer, default=0)
    min_points_required = Column(Integer, default=0)
    is_single_use = Column(Boolean, default=False)

class UserReferral(Base):
    __tablename__ = "user_referrals"

    id = Column(Integer, primary_key=True, index=True)
    referrer_id = Column(Integer, ForeignKey("users.id"), index=True)
    referred_user_id = Column(Integer, ForeignKey("users.id"), unique=True, index=True)
    referral_code = Column(String, unique=True, index=True, nullable=True)
    status = Column(String, default="pending")  # pending, activated, completed
    bonus_points_awarded = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())
    completed_at = Column(DateTime, nullable=True)

    # Relationships
    referrer = relationship("User", foreign_keys=[referrer_id], back_populates="referrals_sent")
    referred_user = relationship("User", foreign_keys=[referred_user_id], back_populates="referrals_received")

# ============================================================================
# NOTIFICATIONS & COMMUNICATION
# ============================================================================

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    type = Column(String)  # status_update, reward, new_feature, pickup_reminder
    channel = Column(String)  # email, sms, push, in_app
    title = Column(String, nullable=True)
    body = Column(Text, nullable=True)
    message = Column(Text, nullable=True)
    related_request_id = Column(Integer, ForeignKey("pickup_requests.id"), nullable=True)
    is_read = Column(Boolean, default=False)
    sent_at = Column(DateTime, server_default=func.now())
    opened_at = Column(DateTime, nullable=True)

    # Relationships
    user = relationship("User", back_populates="notifications")

# ============================================================================
# AUDIT & LOGGING
# ============================================================================

class AuditLog(Base):
    __tablename__ = "audit_log"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String)
    resource_type = Column(String)
    resource_id = Column(Integer)
    old_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    timestamp = Column(DateTime, server_default=func.now())

class DriverLocation(Base):
    __tablename__ = "driver_locations"

    id = Column(Integer, primary_key=True, index=True)
    driver_id = Column(Integer, ForeignKey("users.id"), index=True)
    request_id = Column(Integer, ForeignKey("pickup_requests.id"), index=True)
    latitude = Column(Float)
    longitude = Column(Float)
    accuracy_meters = Column(Integer)
    timestamp = Column(DateTime, server_default=func.now())
