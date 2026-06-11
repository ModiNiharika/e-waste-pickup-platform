from backend.database import SessionLocal
from backend import models
db = SessionLocal()
u = db.query(models.User).filter_by(phone_number='9999999999').first()
print(f"Role in DB is: {u.role}")
