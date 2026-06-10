from database import SessionLocal
import models
db = SessionLocal()
users = db.query(models.User).all()
print("Users:", [u.phone_number for u in users])
try:
    reqs = db.query(models.PickupRequest).all()
    print("Requests:", [(r.id, r.user_id, r.status) for r in reqs])
except Exception as e:
    print(e)
