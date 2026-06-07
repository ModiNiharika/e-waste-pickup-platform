"""
One-time database migration to add missing columns and seed personas.
Run from the backend/ directory.
"""
import sqlite3
import json

DB_PATH = "ewaste.db"

def migrate():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    # Get existing columns
    c.execute("PRAGMA table_info(users)")
    existing_cols = {row[1] for row in c.fetchall()}
    print(f"Existing user columns: {sorted(existing_cols)}")

    # Add missing columns
    migrations = [
        ("role",                     "TEXT DEFAULT 'customer'"),
        ("is_verified",              "INTEGER DEFAULT 0"),
        ("notification_preferences", "TEXT DEFAULT '{}'"),
    ]

    for col, definition in migrations:
        if col not in existing_cols:
            print(f"Adding column: {col}")
            c.execute(f"ALTER TABLE users ADD COLUMN {col} {definition}")
        else:
            print(f"Column {col} already exists — skipping")

    conn.commit()

    # Check pickup_requests for missing cols too
    c.execute("PRAGMA table_info(pickup_requests)")
    pr_cols = {row[1] for row in c.fetchall()}
    pr_migrations = [
        ("sub_category",             "TEXT"),
        ("actual_quantity_collected","INTEGER"),
        ("is_rescheduled",           "INTEGER DEFAULT 0"),
        ("cancellation_reason",      "TEXT"),
        ("recurring_plan",           "TEXT DEFAULT 'One Time'"),
        ("assigned_driver_id",       "INTEGER"),
        ("assigned_collection_point_id", "INTEGER"),
        ("estimated_weight_kg",      "REAL"),
        ("material_breakdown",       "TEXT"),
        ("data_wipe_certificate_url","TEXT"),
        ("driver_photos",            "TEXT DEFAULT '[]'"),
        ("disposal_date",            "TEXT"),
        ("recycled_at",              "TEXT"),
        ("collection_point_notes",   "TEXT"),
        ("promo_code_applied",       "TEXT"),
        ("bonus_points_earned",      "INTEGER DEFAULT 0"),
        ("submitted_at",             "TEXT"),
        ("estimated_points",         "INTEGER DEFAULT 0"),
        ("time_slot",                "TEXT"),
        ("preferred_date",           "TEXT"),
    ]
    for col, definition in pr_migrations:
        if col not in pr_cols:
            print(f"pickup_requests: Adding {col}")
            try:
                c.execute(f"ALTER TABLE pickup_requests ADD COLUMN {col} {definition}")
            except Exception as e:
                print(f"  Warning: {e}")

    conn.commit()

    # Seed personas
    personas = [
        ("9999999999", "Niharika Customer",      "customer",         1250, 1),
        ("8888888888", "Rajesh Driver",           "driver",           0,    1),
        ("7777777777", "Amit Collection Manager", "collection_point", 0,    1),
        ("6666666666", "Super Admin",             "admin",            0,    1),
    ]

    print("\nSeeding personas...")
    for phone, name, role, points, verified in personas:
        c.execute("SELECT id FROM users WHERE phone_number = ?", (phone,))
        row = c.fetchone()
        if row:
            c.execute(
                "UPDATE users SET full_name=?, role=?, total_points=?, is_verified=? WHERE phone_number=?",
                (name, role, points, verified, phone)
            )
            print(f"  Updated: {name} ({role})")
        else:
            c.execute(
                "INSERT INTO users (phone_number, full_name, role, total_points, is_verified) VALUES (?,?,?,?,?)",
                (phone, name, role, points, verified)
            )
            print(f"  Created: {name} ({role})")

    conn.commit()

    # Verify
    c.execute("SELECT phone_number, full_name, role, total_points FROM users ORDER BY id")
    rows = c.fetchall()
    print("\nAll users:")
    for r in rows:
        print(f"  {r[1]} ({r[2]}) — {r[0]}")

    conn.close()
    print("\nMigration complete!")

if __name__ == "__main__":
    migrate()
