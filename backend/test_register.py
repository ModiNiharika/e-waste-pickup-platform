from database import SessionLocal
import models
from schemas import UserRegister, UserRole
import main

db = SessionLocal()
data = UserRegister(phone_number="9999999999", full_name="Test User", role=UserRole.DRIVER)
user = main.register(data, db)
print(user.role)
