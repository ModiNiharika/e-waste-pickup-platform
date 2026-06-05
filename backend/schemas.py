from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime

# Shape of data received from the frontend form
class PickupRequestCreate(BaseModel):
    full_name:          str = Field(..., min_length=2, max_length=100)
    phone_number:       str = Field(..., min_length=10, max_length=15)
    address:            str = Field(..., min_length=5)
    category:           Literal['Mobile', 'Laptop', 'Accessories', 'Large Appliances']
    estimated_quantity: int = Field(default=1, gt=0)
    preferred_date:     Optional[str] = None
    time_slot:          Optional[str] = None
    recurring_plan:     Optional[str] = "One Time"
    rescheduled_from_id: Optional[int] = None

# Shape of data for updating a pending request
class PickupRequestUpdate(BaseModel):
    phone_number:       str = Field(..., min_length=10, max_length=15)
    address:            str = Field(..., min_length=5)
    category:           Literal['Mobile', 'Laptop', 'Accessories', 'Large Appliances']
    estimated_quantity: int = Field(default=1, gt=0)
    preferred_date:     Optional[str] = None
    time_slot:          Optional[str] = None
    recurring_plan:     Optional[str] = "One Time"

# Shape of data sent back after creation
class PickupRequestResponse(BaseModel):
    id:                 int
    address:            str
    category:           str
    estimated_quantity: int
    estimated_points:   int
    status:             str
    is_rescheduled:     bool = False
    preferred_date:     Optional[str] = None
    time_slot:          Optional[str] = None
    recurring_plan:     Optional[str] = "One Time"
    submitted_at:       Optional[datetime] = None

    class Config:
        from_attributes = True


# Shape returned by the admin list endpoint (includes joined user fields)
class AdminPickupRequestResponse(BaseModel):
    id:                 int
    address:            str
    category:           str
    estimated_quantity: int
    estimated_points:   int
    status:             str
    preferred_date:     Optional[str] = None
    time_slot:          Optional[str] = None
    recurring_plan:     Optional[str] = "One Time"
    submitted_at:       Optional[datetime] = None
    full_name:          Optional[str] = None
    phone_number:       Optional[str] = None


# Status update payload for PATCH /api/requests/{id}/status
class StatusUpdate(BaseModel):
    status: Literal['Pending', 'Accepted', 'Pickup Scheduled', 'Completed', 'Cancelled']

# Cancel payload for POST /api/requests/{id}/cancel
class CancelRequestPayload(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=15)
    reason: Optional[str] = None

# Reschedule payload for PATCH /api/requests/{id}/reschedule
class RescheduleRequestPayload(BaseModel):
    phone_number:   str = Field(..., min_length=10, max_length=15)
    preferred_date: str = Field(..., min_length=1)
    time_slot:      str = Field(..., min_length=1)


# --- Tracking endpoint schemas ---

class TrackingRequest(BaseModel):
    id:                 int
    category:           str
    address:            str
    estimated_quantity: int
    estimated_points:   int
    status:             str
    is_rescheduled:     bool = False
    preferred_date:     Optional[str] = None
    time_slot:          Optional[str] = None
    recurring_plan:     Optional[str] = "One Time"
    submitted_at:       Optional[datetime] = None

    class Config:
        from_attributes = True

class TrackingUser(BaseModel):
    full_name:    str
    total_points: int

class TrackingResponse(BaseModel):
    user:     TrackingUser
    requests: list[TrackingRequest]
