from pydantic import BaseModel, Field
from typing import Optional, Literal, List, Dict, Any
from datetime import datetime
from enum import Enum

# ============================================================================
# ENUMS
# ============================================================================

class UserRole(str, Enum):
    CUSTOMER = "customer"
    DRIVER = "driver"
    COLLECTION_POINT = "collection_point"
    ADMIN = "admin"

# ============================================================================
# AUTH & USER SCHEMAS
# ============================================================================

class UserLogin(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=10)

class UserRegister(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=10)
    full_name: str
    email: Optional[str] = None
    role: UserRole = UserRole.CUSTOMER
    facility_name: Optional[str] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    full_name: Optional[str]
    phone_number: str
    email: Optional[str]
    role: UserRole
    total_points: int
    account_status: Optional[str] = "active"
    facility_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ============================================================================
# PICKUP REQUEST SCHEMAS (ENHANCED)
# ============================================================================

class PickupRequestCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    phone_number: str = Field(..., min_length=10, max_length=15)
    address: str = Field(..., min_length=5)
    category: Literal['Mobile', 'Laptop', 'Accessories', 'Large Appliances']
    sub_category: Optional[str] = None
    estimated_quantity: int = Field(default=1, gt=0)
    preferred_date: Optional[str] = None
    time_slot: Optional[str] = None
    recurring_plan: Optional[str] = "One Time"
    rescheduled_from_id: Optional[int] = None
    promo_code: Optional[str] = None

class PickupRequestUpdate(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=15)
    address: str = Field(..., min_length=5)
    category: Literal['Mobile', 'Laptop', 'Accessories', 'Large Appliances']
    estimated_quantity: int = Field(default=1, gt=0)
    preferred_date: Optional[str] = None
    time_slot: Optional[str] = None
    recurring_plan: Optional[str] = "One Time"

class PickupRequestResponse(BaseModel):
    id: int
    address: str
    category: str
    sub_category: Optional[str]
    estimated_quantity: int
    estimated_points: int
    status: str
    is_rescheduled: bool = False
    preferred_date: Optional[str] = None
    time_slot: Optional[str] = None
    recurring_plan: Optional[str] = "One Time"
    submitted_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class PickupDetailResponse(PickupRequestResponse):
    assigned_driver_id: Optional[int] = None
    assigned_collection_point_id: Optional[int] = None
    actual_quantity_collected: Optional[int] = None
    disposal_date: Optional[datetime] = None
    material_breakdown: Optional[Dict[str, float]] = None

class AdminPickupRequestResponse(BaseModel):
    id: int
    address: str
    category: str
    sub_category: Optional[str] = None
    estimated_quantity: int
    estimated_points: int
    status: str
    preferred_date: Optional[str] = None
    time_slot: Optional[str] = None
    submitted_at: Optional[datetime] = None
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    assigned_driver_id: Optional[int] = None
    assigned_collection_point_id: Optional[int] = None

class StatusUpdate(BaseModel):
    status: Literal['Pending', 'Accepted', 'Scheduled', 'In Transit', 'Collected', 'At Facility', 'Processing', 'Completed', 'Recycled', 'Cancelled']
    assigned_driver_id: Optional[int] = None
    assigned_collection_point_id: Optional[int] = None

class CancelRequestPayload(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=15)
    reason: Optional[str] = None

class RescheduleRequestPayload(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=15)
    preferred_date: str = Field(..., min_length=1)
    time_slot: str = Field(..., min_length=1)

# ============================================================================
# TRACKING SCHEMAS
# ============================================================================

class TrackingRequest(BaseModel):
    id: int
    category: Optional[str] = "Unknown"
    address: Optional[str] = "Unknown"
    estimated_quantity: Optional[int] = 1
    estimated_points: Optional[int] = 0
    status: Optional[str] = "Pending"
    is_rescheduled: bool = False
    preferred_date: Optional[str] = None
    time_slot: Optional[str] = None
    submitted_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class TrackingUser(BaseModel):
    full_name: Optional[str] = None
    total_points: Optional[int] = 0

class TrackingResponse(BaseModel):
    user: TrackingUser
    requests: list[TrackingRequest]

# ============================================================================
# MILESTONE & JOURNEY SCHEMAS
# ============================================================================

class MilestoneResponse(BaseModel):
    id: int
    request_id: int
    status: str
    timestamp: datetime
    location: Optional[str]
    notes: Optional[str]

    class Config:
        from_attributes = True

class JourneyResponse(BaseModel):
    request_id: int
    milestones: List[MilestoneResponse]
    current_status: str
    estimated_recycled_date: Optional[datetime] = None

# ============================================================================
# DRIVER SCHEMAS
# ============================================================================

class DriverProfileCreate(BaseModel):
    vehicle_type: str
    license_number: str
    insurance_expiry: str

class DriverProfileResponse(BaseModel):
    id: int
    user_id: int
    vehicle_type: str
    is_approved: bool
    rating: float
    completed_pickups: int

    class Config:
        from_attributes = True

class DriverJobResponse(BaseModel):
    request_id: int
    customer_name: str
    customer_phone: str
    address: str
    category: str
    estimated_quantity: int

class DriverLocationUpdate(BaseModel):
    request_id: int
    latitude: float
    longitude: float
    accuracy_meters: int

# ============================================================================
# COLLECTION POINT SCHEMAS
# ============================================================================

class CollectionPointProfileCreate(BaseModel):
    organization_name: str
    facility_type: str
    address: str
    phone_number: str
    gst_number: Optional[str] = None

class CollectionPointProfileResponse(BaseModel):
    id: int
    organization_name: str
    facility_type: str
    address: str
    certifications: List[str]
    total_items_processed: int

    class Config:
        from_attributes = True

# ============================================================================
# PAYMENT & MONETIZATION SCHEMAS
# ============================================================================

class PaymentResponse(BaseModel):
    id: int
    user_id: int
    type: str
    amount_inr: float
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class PromoCodeValidate(BaseModel):
    code: str

class PromoCodeResponse(BaseModel):
    code: str
    type: str
    value: float
    is_valid: bool
    message: str

# ============================================================================
# NOTIFICATION SCHEMAS
# ============================================================================

class NotificationResponse(BaseModel):
    id: int
    type: str
    channel: str
    title: str
    body: str
    is_read: bool
    sent_at: datetime

    class Config:
        from_attributes = True

# ============================================================================
# STATS & ANALYTICS
# ============================================================================

class UserStats(BaseModel):
    total_pickups: int
    completed_pickups: int
    total_points: int
    total_weight_kg: float
    carbon_saved_kg: float

class AdminAnalytics(BaseModel):
    total_users: int
    total_requests: int
    completed_requests: int
    total_weight_processed_kg: float
    total_points_distributed: int

# ============================================================================
# CERTIFICATE SCHEMA
# ============================================================================

class CertificateResponse(BaseModel):
    request_id: int
    customer_name: str
    category: str
    quantity: int
    points_earned: int
    pickup_date: datetime
    certificate_url: str

    class Config:
        from_attributes = True
