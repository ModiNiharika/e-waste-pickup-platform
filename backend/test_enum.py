from schemas import UserRegister
from models import UserRole
data = UserRegister(phone_number="1112223334", full_name="Test")
print("Role:", data.role)
print("Is str?", isinstance(data.role, str))
try:
    print("Value:", data.role.value)
except Exception as e:
    print("Error:", e)
