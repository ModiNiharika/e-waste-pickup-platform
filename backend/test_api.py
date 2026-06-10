import asyncio
from fastapi.testclient import TestClient
from main import app
from database import Base, engine, SessionLocal
import models

client = TestClient(app)

def test_register():
    response = client.post(
        "/api/auth/register",
        json={"phone_number": "9998887776", "full_name": "Test User"}
    )
    print("REGISTER RESPONSE:", response.status_code, response.json())

def test_track():
    response = client.get("/api/requests/track?phone=9998887776")
    print("TRACK RESPONSE:", response.status_code, response.json())

if __name__ == "__main__":
    test_register()
    test_track()
