import requests

# 1. Register a new user without a full_name? Wait, register REQUIRES full_name: str
# But if we create a user in DB with full_name=None directly, or if the db has it.
# Let's see how a user can have full_name=None.
import sqlite3
conn = sqlite3.connect('backend/ewaste.db')
c = conn.cursor()
c.execute("INSERT OR REPLACE INTO users (phone_number, role) VALUES ('5555555555', 'customer')")
conn.commit()
conn.close()

# 2. Login to get token
resp = requests.post('http://127.0.0.1:8000/api/auth/login', json={'phone_number': '5555555555'})
token = resp.json()['access_token']

# 3. Hit /api/requests/track
resp2 = requests.get('http://127.0.0.1:8000/api/requests/track?phone=5555555555', headers={'Authorization': f'Bearer {token}'})
print(resp2.status_code)
print(resp2.text)
