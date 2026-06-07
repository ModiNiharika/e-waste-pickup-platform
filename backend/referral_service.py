"""
Referral System - Viral growth through referrals
"""

from datetime import datetime
from sqlalchemy.orm import Session
import models
import secrets


class ReferralService:

    REFERRAL_BONUS = 500  # Points for both referrer and referee
    SHARE_MESSAGE = "Join Chakra and earn rewards for recycling! Use code: {code}"

    @staticmethod
    def generate_referral_code(user_id: int) -> str:
        """Generate unique referral code"""
        return f"CHAKRA_{secrets.token_hex(8).upper()[:12]}"

    @staticmethod
    def get_referral_code(user_id: int, db: Session) -> str:
        """Get or create user's referral code"""
        user = db.query(models.User).filter(models.User.id == user_id).first()

        if not user.referral_code:
            user.referral_code = ReferralService.generate_referral_code(user_id)
            db.commit()

        return user.referral_code

    @staticmethod
    def track_referral(referrer_id: int, referee_phone: str, db: Session):
        """Track new referral when referee signs up"""
        referee = db.query(models.User).filter(
            models.User.phone_number == referee_phone
        ).first()

        if not referee or referrer_id == referee.id:
            return {"error": "Invalid referral"}

        # Create referral record
        referral = models.UserReferral(
            referrer_id=referrer_id,
            referred_user_id=referee.id,
            status="pending"
        )
        db.add(referral)
        db.commit()

        return {
            "status": "pending",
            "referee": referee.full_name,
            "bonus_pending": ReferralService.REFERRAL_BONUS
        }

    @staticmethod
    def complete_referral(referral_id: int, db: Session):
        """Award bonus when referee completes first pickup"""
        referral = db.query(models.UserReferral).filter(
            models.UserReferral.id == referral_id
        ).first()

        if not referral or referral.status == "completed":
            return

        # Award points to both
        referrer = db.query(models.User).filter(
            models.User.id == referral.referrer_id
        ).first()
        referee = db.query(models.User).filter(
            models.User.id == referral.referred_user_id
        ).first()

        referrer.total_points += ReferralService.REFERRAL_BONUS
        referee.total_points += ReferralService.REFERRAL_BONUS

        referral.status = "completed"
        referral.completed_at = datetime.now()

        db.commit()

        return {
            "status": "completed",
            "referrer_bonus": ReferralService.REFERRAL_BONUS,
            "referee_bonus": ReferralService.REFERRAL_BONUS
        }

    @staticmethod
    def get_referral_stats(user_id: int, db: Session) -> dict:
        """Get user's referral stats"""
        referrals = db.query(models.UserReferral).filter(
            models.UserReferral.referrer_id == user_id
        ).all()

        completed = sum(1 for r in referrals if r.status == "completed")
        pending = sum(1 for r in referrals if r.status == "pending")
        total_bonus = completed * ReferralService.REFERRAL_BONUS

        return {
            "referral_code": ReferralService.get_referral_code(user_id, db),
            "total_referrals": len(referrals),
            "completed_referrals": completed,
            "pending_referrals": pending,
            "total_bonus_earned": total_bonus,
            "share_message": ReferralService.SHARE_MESSAGE.format(
                code=ReferralService.get_referral_code(user_id, db)
            )
        }
