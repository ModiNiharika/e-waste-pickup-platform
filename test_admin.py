import requests
API_BASE = "http://127.0.0.1:8000"
resp = requests.get(f"{API_BASE}/admin/analytics", headers={"X-Admin-Token": "ECO-ADMIN-2024"})
print("Admin Endpoint:", resp.status_code)
