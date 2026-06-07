"""
Promo Code System - Discounts and marketing campaigns
"""

from datetime import datetime
from sqlalchemy.orm import Session
import models


class PromoService:

    @staticmethod
    def validate_code(code: str, user_id: int, db: Session) -> dict:
        """Validate promo code — returns is_valid + discount fields."""
        promo = db.query(models.PromoCode).filter(
            models.PromoCode.code == code.upper()
        ).first()

        if not promo:
            return {"is_valid": False, "message": "Promo code not found."}

        if not promo.is_active:
            return {"is_valid": False, "message": "This code is no longer active."}

        # Expiry check — safe against None
        if promo.expiry_date and promo.expiry_date < datetime.utcnow():
            return {"is_valid": False, "message": "Promo code has expired."}

        # Uses check — use current_uses vs max_uses (not uses_remaining which defaults 0)
        if promo.max_uses is not None and (promo.current_uses or 0) >= promo.max_uses:
            return {"is_valid": False, "message": "Promo code usage limit reached."}

        # Single-use per-user check
        is_single_use = getattr(promo, 'is_single_use', False)
        if is_single_use:
            existing = db.query(models.PickupRequest).filter(
                models.PickupRequest.user_id == user_id,
                models.PickupRequest.promo_code_applied == code.upper()
            ).first()
            if existing:
                return {"is_valid": False, "message": "You have already used this code."}

        # Build discount description
        if promo.discount_percent:
            desc = f"{promo.discount_percent}% off your pickup"
        elif promo.discount_rupees:
            desc = f"₹{promo.discount_rupees} off"
        elif promo.value:
            desc = f"+{int(promo.value)} bonus points"
        else:
            desc = promo.description or "Discount applied"

        return {
            "is_valid": True,
            "code": promo.code,
            "discount_percent": promo.discount_percent or 0,
            "discount_rupees": promo.discount_rupees or 0,
            "discount_points": int(promo.value or 0) if not (promo.discount_percent or promo.discount_rupees) else 0,
            "message": f"✓ {desc}",
            "description": promo.description or desc,
        }

    @staticmethod
    def apply_code(pickup_id: int, code: str, db: Session):
        """Apply promo code to pickup"""
        req = db.query(models.PickupRequest).filter(
            models.PickupRequest.id == pickup_id
        ).first()

        promo = db.query(models.PromoCode).filter(
            models.PromoCode.code == code.upper()
        ).first()

        if not promo:
            return {"error": "Invalid code"}

        # Calculate discount
        discount = 0
        if promo.discount_percent:
            discount = int(req.estimated_points * (promo.discount_percent / 100))
        elif promo.discount_rupees:
            discount = int(promo.discount_rupees * 10)  # Convert rupees to points

        # Apply
        req.promo_code_applied = code
        req.bonus_points_earned = discount
        promo.current_uses = (promo.current_uses or 0) + 1
        if promo.uses_remaining is not None and promo.uses_remaining > 0:
            promo.uses_remaining -= 1

        db.commit()

        return {
            "status": "success",
            "discount_points": discount,
            "new_total": req.estimated_points + discount
        }

    @staticmethod
    def create_admin_code(
        code: str,
        description: str,
        discount_percent: int = 0,
        discount_rupees: int = 0,
        expiry_days: int = 30,
        max_uses: int = 100,
        min_points: int = 0,
        db: Session = None
    ):
        """Create new promo code (admin only)"""
        from datetime import timedelta

        promo = models.PromoCode(
            code=code.upper(),
            description=description,
            discount_percent=discount_percent,
            discount_rupees=discount_rupees,
            expiry_date=datetime.now() + timedelta(days=expiry_days),
            max_uses=max_uses,
            current_uses=0,
            uses_remaining=max_uses,
            is_active=True,
        )

        if db:
            db.add(promo)
            db.commit()
            return promo

        return promo


# Predefined campaign codes
DEFAULT_CODES = {
    'WELCOME50': {
        'description': 'Welcome: 50 points bonus',
        'discount_percent': 0,
        'discount_rupees': 50,
        'max_uses': 500,
        'expiry_days': 90
    },
    'REFER10': {
        'description': 'Referral: 10% bonus',
        'discount_percent': 10,
        'max_uses': 1000,
        'expiry_days': 365
    },
    'EARTH50': {
        'description': 'Earth Day: 50 pts bonus',
        'discount_rupees': 50,
        'max_uses': 200,
        'expiry_days': 7
    },
    'BULK20': {
        'description': 'Bulk pickup: 20% off',
        'discount_percent': 20,
        'min_points': 1000,
        'max_uses': 100,
        'expiry_days': 30
    }
}
