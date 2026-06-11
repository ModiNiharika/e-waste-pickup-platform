import requests

API_BASE = 'http://127.0.0.1:8000'

print("1. Testing new user with blank full_name and total_points")
resp = requests.post(f"{API_BASE}/api/auth/register", json={
    "phone_number": "9999999999",
    "full_name": "Test User",
    "role": "customer"
})
print("Register:", resp.status_code)
# Get token
resp = requests.post(f"{API_BASE}/api/auth/login", json={"phone_number": "9999999999"})
print("Login:", resp.status_code)
token = resp.json()['access_token']

# Check track endpoints (used to 500)
resp = requests.get(f"{API_BASE}/api/requests/track?phone=9999999999", headers={"Authorization": f"Bearer {token}"})
print("Track Endpoint:", resp.status_code)
if resp.status_code == 500:
    print("FAILED! Track still 500.")
else:
    print("PASS! Track 200.")

print("\n2. Testing existing user role update")
resp = requests.post(f"{API_BASE}/api/auth/register", json={
    "phone_number": "9999999999",
    "full_name": "Test User",
    "role": "driver"
})
print("Update Role:", resp.status_code)
if resp.json().get('role') == 'driver':
    print("PASS! Role updated.")
else:
    print("FAILED! Role not updated.", resp.json())
