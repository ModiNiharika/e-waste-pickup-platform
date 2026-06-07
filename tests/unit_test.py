import sys
import os
import unittest
from datetime import datetime, timedelta

# Add backend dir to path
sys.path.append(os.path.abspath('backend'))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database import Base
import models
from auth_service import normalize_phone_number, calculate_points, calculate_carbon_saved
from promo_service import PromoService
from referral_service import ReferralService

# Setup in-memory sqlite for tests
engine = create_engine("sqlite:///:memory:")
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class TestAuthServiceHelpers(unittest.TestCase):
    def test_normalize_phone_number(self):
        # Test 10-digit number
        self.assertEqual(normalize_phone_number("9876543210"), "9876543210")
        
        # Test with spaces and dashes
        self.assertEqual(normalize_phone_number("987-654-3210"), "9876543210")
        self.assertEqual(normalize_phone_number(" 987 654 3210 "), "9876543210")
        
        # Test India country code prefix
        self.assertEqual(normalize_phone_number("919876543210"), "9876543210")
        self.assertEqual(normalize_phone_number("+91 98765-43210"), "9876543210")
        
        # Test invalid phone number throws ValueError
        with self.assertRaises(ValueError):
            normalize_phone_number("12345")
        with self.assertRaises(ValueError):
            normalize_phone_number("1234567890123")

    def test_calculate_points(self):
        # Base categories
        self.assertEqual(calculate_points("Mobile", quantity=2), 400)
        self.assertEqual(calculate_points("Laptop", quantity=1), 500)
        self.assertEqual(calculate_points("Accessories", quantity=5), 250)
        
        # Special Large Appliances
        self.assertEqual(calculate_points("Large Appliances", "Refrigerator", 1), 1200)
        self.assertEqual(calculate_points("Large Appliances", "AC", 2), 2200)
        self.assertEqual(calculate_points("Large Appliances", "Washing Machine", 1), 1050)
        
        # General Large Appliance
        self.assertEqual(calculate_points("Large Appliances", "Other", 1), 1000)

    def test_calculate_carbon_saved(self):
        self.assertAlmostEqual(calculate_carbon_saved("Mobile", quantity=4), 0.20)
        self.assertAlmostEqual(calculate_carbon_saved("Laptop", quantity=1), 0.50)
        self.assertAlmostEqual(calculate_carbon_saved("Large Appliances", "Refrigerator", 1), 3.0)
        self.assertAlmostEqual(calculate_carbon_saved("Large Appliances", "Other", 2), 5.0)

class TestPromoService(unittest.TestCase):
    def setUp(self):
        Base.metadata.create_all(bind=engine)
        self.db = TestingSessionLocal()
        
        # Create a test user
        self.user = models.User(
            phone_number="9999999999",
            full_name="Promo Test User",
            role=models.UserRole.CUSTOMER,
            total_points=100
        )
        self.db.add(self.user)
        self.db.commit()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(bind=engine)

    def test_validate_and_apply_promo(self):
        # Create a promo code
        promo = PromoService.create_admin_code(
            code="WELCOME50",
            description="Welcome Bonus",
            discount_percent=0,
            discount_rupees=50,
            expiry_days=5,
            max_uses=10,
            db=self.db
        )
        
        # Validate code
        res = PromoService.validate_code("WELCOME50", self.user.id, self.db)
        self.assertTrue(res["is_valid"])
        self.assertEqual(res["discount_rupees"], 50)
        
        # Create a pickup request to apply to
        req = models.PickupRequest(
            user_id=self.user.id,
            address="Test Address",
            category="Mobile",
            estimated_quantity=1,
            estimated_points=200,
            status=models.RequestStatus.PENDING,
            preferred_date="2026-06-15",
            time_slot="Morning"
        )
        self.db.add(req)
        self.db.commit()
        
        # Apply promo code
        apply_res = PromoService.apply_code(req.id, "WELCOME50", self.db)
        self.assertEqual(apply_res["status"], "success")
        # 50 rupees is converted to 500 points (50 * 10)
        self.assertEqual(apply_res["discount_points"], 500)
        self.assertEqual(apply_res["new_total"], 700)
        
        # Verify uses decreased
        db_promo = self.db.query(models.PromoCode).filter(models.PromoCode.code == "WELCOME50").first()
        self.assertEqual(db_promo.uses_remaining, 9)

class TestReferralService(unittest.TestCase):
    def setUp(self):
        Base.metadata.create_all(bind=engine)
        self.db = TestingSessionLocal()
        
        # Create referrer user
        self.referrer = models.User(
            phone_number="8888888888",
            full_name="Referrer User",
            role=models.UserRole.CUSTOMER,
            total_points=100
        )
        # Create referee user
        self.referee = models.User(
            phone_number="7777777777",
            full_name="Referee User",
            role=models.UserRole.CUSTOMER,
            total_points=50
        )
        self.db.add(self.referrer)
        self.db.add(self.referee)
        self.db.commit()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(bind=engine)

    def test_referral_flow(self):
        # Generate code
        code = ReferralService.get_referral_code(self.referrer.id, self.db)
        self.assertTrue(code.startswith("CHAKRA_"))
        
        # Track referral
        res = ReferralService.track_referral(self.referrer.id, self.referee.phone_number, self.db)
        self.assertEqual(res["status"], "pending")
        self.assertEqual(res["referee"], "Referee User")
        
        # Verify pending record
        referral = self.db.query(models.UserReferral).filter(
            models.UserReferral.referrer_id == self.referrer.id
        ).first()
        self.assertIsNotNone(referral)
        self.assertEqual(referral.status, "pending")
        
        # Complete referral
        complete_res = ReferralService.complete_referral(referral.id, self.db)
        self.assertEqual(complete_res["status"], "completed")
        self.assertEqual(complete_res["referrer_bonus"], 500)
        self.assertEqual(complete_res["referee_bonus"], 500)
        
        # Verify points awarded
        self.assertEqual(self.referrer.total_points, 600)
        self.assertEqual(self.referee.total_points, 550)
        
        # Stats verification
        stats = ReferralService.get_referral_stats(self.referrer.id, self.db)
        self.assertEqual(stats["total_referrals"], 1)
        self.assertEqual(stats["completed_referrals"], 1)
        self.assertEqual(stats["pending_referrals"], 0)
        self.assertEqual(stats["total_bonus_earned"], 500)

if __name__ == "__main__":
    unittest.main()
