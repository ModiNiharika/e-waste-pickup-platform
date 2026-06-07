import sys
import os

# Add backend dir to path
sys.path.append(os.path.abspath('backend'))

from fastapi.testclient import TestClient
from main import app, get_db
from database import Base
import models
import schemas
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

test_engine = create_engine("sqlite:///test.db", connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

Base.metadata.create_all(bind=test_engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)

def run_tests():
    bugs = []
    
    # 1. Register a user
    print("Testing user registration...")
    reg_response = client.post("/api/auth/register", json={
        "phone_number": "9999999999",
        "full_name": "Test User",
        "role": "customer"
    })
    if reg_response.status_code != 200:
        bugs.append(f"Registration failed: {reg_response.text}")
        return bugs
    
    user_data = reg_response.json()
    print("User registered:", user_data)
    
    # 2. Login user
    print("Testing user login...")
    login_response = client.post("/api/auth/login", json={
        "phone_number": "9999999999"
    })
    if login_response.status_code != 200:
        bugs.append(f"Login failed: {login_response.text}")
        return bugs
        
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # 3. Create Pickup Request
    print("Testing create pickup request...")
    req_response = client.post("/api/requests", json={
        "full_name": "Test User",
        "phone_number": "9999999999",
        "address": "123 Test St",
        "category": "Mobile",
        "estimated_quantity": 2,
        "preferred_date": "2026-06-10",
        "time_slot": "Morning"
    })
    if req_response.status_code != 200:
        bugs.append(f"Create pickup request failed: {req_response.text}")
    else:
        req_id = req_response.json()["id"]
        print("Pickup request created:", req_id)
        
        # 4. Get tracking
        print("Testing tracking...")
        track_resp = client.get(f"/api/requests/track?phone=9999999999")
        if track_resp.status_code != 200:
            bugs.append(f"Tracking failed: {track_resp.text}")
            
        # 5. Get Notifications
        print("Testing notifications...")
        notif_resp = client.get("/api/notifications", headers=headers)
        if notif_resp.status_code != 200:
            bugs.append(f"Notifications failed: {notif_resp.text}")
            
        # 6. Referral
        print("Testing referral code lookup...")
        try:
            ref_resp = client.get("/api/users/me/referral-code", headers=headers)
            if ref_resp.status_code != 200:
                bugs.append(f"Referral code failed: {ref_resp.text}")
        except Exception as e:
            bugs.append(f"Referral code exception: {str(e)}")
            
        print("Testing track referral...")
        try:
            track_ref_resp = client.post("/api/referrals/track?referrer_code=TEST&referee_phone=8888888888")
            if track_ref_resp.status_code != 200:
                bugs.append(f"Track referral failed: {track_ref_resp.text}")
        except Exception as e:
            bugs.append(f"Track referral exception: {str(e)}")
            
        # 7. Admin update status to Completed
        print("Testing admin status update to Completed...")
        admin_headers = {"X-Admin-Token": "ECO-ADMIN-2024"}
        admin_resp = client.patch(f"/api/requests/{req_id}/status", json={"status": "Completed"}, headers=admin_headers)
        if admin_resp.status_code != 200:
            bugs.append(f"Admin status update failed: {admin_resp.text}")
            
        # 8. User cancel request
        print("Testing user cancel request...")
        cancel_resp = client.post(f"/api/requests/{req_id}/cancel", json={
            "phone_number": "9999999999",
            "reason": "Changed my mind"
        })
        if cancel_resp.status_code == 200:
            bugs.append(f"User cancel should have failed for Completed request!")

        # 9. Verify payment (should now succeed since points are awarded on Completed)
        print("Testing payment creation...")
        pay_resp = client.post(f"/api/payments/create-order?user_id={user_data['id']}&points=100")
        if pay_resp.status_code != 200:
            bugs.append(f"Payment create order failed: {pay_resp.text}")
            
    print("\n--- BUGS FOUND ---")
    for b in bugs:
        print(b)
        
if __name__ == "__main__":
    run_tests()
