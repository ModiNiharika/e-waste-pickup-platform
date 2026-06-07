"""
Comprehensive seed — run from the backend/ directory.
Usage:
    python seed_personas.py           # skip if data already exists
    python seed_personas.py --force   # wipe everything and recreate
"""
import sys, os
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from database import SessionLocal, engine
import models
from datetime import datetime, timedelta

FORCE = "--force" in sys.argv


def ago(days: float, hour: int = 10) -> datetime:
    base = datetime.utcnow() - timedelta(days=days)
    return base.replace(hour=hour, minute=0, second=0, microsecond=0)


def seed():
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # ── Optional wipe ─────────────────────────────────────────────────────
        if FORCE:
            print("Wiping existing data …")
            for model in [
                models.AuditLog, models.DriverLocation, models.Notification,
                models.UserReferral, models.Payment, models.PickupMilestone,
                models.PickupRequest, models.CollectionPointProfile,
                models.DriverProfile, models.PromoCode, models.User,
            ]:
                db.query(model).delete()
            db.commit()
            print("  Done.\n")

        # ── 1. Users ──────────────────────────────────────────────────────────
        # (phone, name, role, total_points, referral_code, email)
        user_defs = [
            ("9999999999", "Niharika Sharma",   "customer",         3350, "NIH001", "niharika@example.com"),
            ("9876543210", "Priya Mehta",        "customer",         1500, "PRI002", "priya@example.com"),
            ("9123456789", "Suresh Patil",       "customer",         1500, "SUR003", "suresh@example.com"),
            ("8765432109", "Aditya Rao",         "customer",            0, "ADI004", "aditya@example.com"),
            ("7654321098", "Kavitha Nair",       "customer",          250, "KAV005", "kavitha@example.com"),
            ("8888888888", "Rajesh Kumar",       "driver",              0, None,     "rajesh.driver@example.com"),
            ("8765432108", "Mohammed Ali",       "driver",              0, None,     "mohammed.driver@example.com"),
            ("7777777777", "Amit Joshi",         "collection_point",    0, None,     "amit.facility@example.com"),
            ("7666666666", "Preethi Reddy",      "collection_point",    0, None,     "preethi.facility@example.com"),
            ("6666666666", "Super Admin",        "admin",               0, None,     "admin@chakra.app"),
        ]

        user_map = {}
        for phone, name, role, pts, ref_code, email in user_defs:
            u = db.query(models.User).filter(models.User.phone_number == phone).first()
            if u:
                u.full_name = name; u.role = role; u.total_points = pts
                u.email = email
                if ref_code:
                    u.referral_code = ref_code
            else:
                u = models.User(
                    phone_number=phone, full_name=name, role=role,
                    total_points=pts, is_verified=True,
                    referral_code=ref_code, email=email,
                )
                db.add(u)
            user_map[phone] = u

        db.flush()
        db.commit()
        print(f"[1] Users upserted: {len(user_defs)}")

        niharika = user_map["9999999999"]
        priya    = user_map["9876543210"]
        suresh   = user_map["9123456789"]
        aditya   = user_map["8765432109"]
        kavitha  = user_map["7654321098"]
        drv1     = user_map["8888888888"]   # Rajesh Kumar
        drv2     = user_map["8765432108"]   # Mohammed Ali
        fac1     = user_map["7777777777"]   # GreenCycle Hub
        fac2     = user_map["7666666666"]   # EcoProcess Centre

        # ── 2. Driver profiles ────────────────────────────────────────────────
        driver_defs = [
            (drv1, "car",   "KA05MN1234", "2027-06-30", True, 4.8, 47, 124.5),
            (drv2, "truck", "KA03TF5678", "2026-12-31", True, 4.6, 31,  98.0),
        ]
        for user, vtype, lic, ins, approved, rating, pickups, weight in driver_defs:
            dp = db.query(models.DriverProfile).filter(
                models.DriverProfile.user_id == user.id
            ).first()
            if not dp:
                dp = models.DriverProfile(user_id=user.id)
                db.add(dp)
            dp.vehicle_type = vtype; dp.license_number = lic
            dp.insurance_expiry = ins; dp.is_approved = approved
            dp.rating = rating; dp.completed_pickups = pickups
            dp.total_weight_collected_kg = weight

        # ── 3. Collection point profiles ──────────────────────────────────────
        facility_defs = [
            (fac1, "GreenCycle Hub",    "recycling_center",
             "14th Cross, Koramangala, Bengaluru 560034",  "7777777777",
             "29AABCG1234N1Z5", ["ISO9001", "E-Stewards", "R2"], 312),
            (fac2, "EcoProcess Centre", "recycling_center",
             "Sector 7, Whitefield, Bengaluru 560066",     "7666666666",
             "29AABCE5678M1Z2", ["ISO14001", "R2"],        198),
        ]
        for user, org, ftype, addr, ph, gst, certs, processed in facility_defs:
            cp = db.query(models.CollectionPointProfile).filter(
                models.CollectionPointProfile.user_id == user.id
            ).first()
            if not cp:
                cp = models.CollectionPointProfile(user_id=user.id)
                db.add(cp)
            cp.organization_name = org; cp.facility_type = ftype
            cp.address = addr; cp.phone_number = ph
            cp.gst_number = gst; cp.certifications = certs
            cp.total_items_processed = processed

        db.flush()
        db.commit()
        print("[2] Driver & collection point profiles upserted.")

        # ── 4. Pickup requests ────────────────────────────────────────────────
        existing_count = db.query(models.PickupRequest).count()
        if existing_count > 0:
            print(f"[3] Skipped requests — {existing_count} already exist (use --force to recreate).\n")
        else:
            addrs = [
                "Flat 201, Greenview Apts, Koramangala, Bengaluru 560034",
                "Flat 402, Sunrise Residency, HSR Layout, Bengaluru 560102",
                "14 MG Road, Brigade Towers, Bengaluru 560001",
                "Flat 3B, Prestige Towers, Indiranagar, Bengaluru 560038",
                "Plot 22, 5th Street, JP Nagar, Bengaluru 560078",
            ]
            slots = ["10:00 AM – 12:00 PM", "12:00 PM – 2:00 PM", "2:00 PM – 4:00 PM", "4:00 PM – 6:00 PM"]

            # Each row:
            # (owner, status, category, sub_category, qty, pts,
            #  days_ago, driver, facility,
            #  weight_kg, material_breakdown, recycled_days_ago, notes)
            rows = [
                # ══ NIHARIKA — fully recycled (oldest first) ══
                (niharika, "Recycled",   "Laptop",          "Gaming Laptop",    1,  500, 45, drv1, fac1,  2.5,
                 {"metals": 1.6, "plastics": 0.7, "circuit_boards": 0.2}, 38,
                 "Verified: data-wiped and shredded."),
                (niharika, "Recycled",   "Mobile",          "Smartphone",       2,  400, 38, drv1, fac1,  0.4,
                 {"metals": 0.2, "plastics": 0.15, "glass": 0.05},        31,
                 "2 smartphones – data cleared."),
                (niharika, "Recycled",   "Large Appliances","Refrigerator",     1, 1200, 30, drv2, fac1, 15.0,
                 {"metals": 9.0, "plastics": 4.5, "refrigerant": 1.5},    23,
                 "Refrigerant extracted; metals recovered."),
                (niharika, "Recycled",   "Accessories",     "Headphones",       3,  150, 22, drv1, fac2,  1.5,
                 {"metals": 0.6, "plastics": 0.75, "rubber": 0.15},       16,
                 "3 pairs — cable and driver components separated."),

                # ══ NIHARIKA — completed ══
                (niharika, "Completed",  "Large Appliances","AC",               1, 1100, 18, drv1, fac1, 15.0,
                 {"metals": 9.5, "plastics": 4.2, "refrigerant": 1.3},    12,
                 "AC unit fully processed — compressor recovered."),

                # ══ NIHARIKA — in-progress, various stages ══
                (niharika, "Processing", "Mobile",          "Tablet",           1,  200, 14, drv2, fac1,  0.6,
                 None, None, "Battery removed; being processed."),
                (niharika, "At Facility","Laptop",          "MacBook",          1,  500, 10, drv1, fac1,  2.5,
                 None, None, "Received at facility; awaiting processing."),
                (niharika, "In Transit", "Large Appliances","Washing Machine",  1, 1050,  7, drv2, None, 15.0,
                 None, None, None),
                (niharika, "Collected",  "Accessories",     "Keyboard",         2,  100,  5, drv1, None,  1.0,
                 None, None, None),
                (niharika, "Scheduled",  "Mobile",          "Smartphone",       1,  200,  3, None, None,  0.2,
                 None, None, None),
                (niharika, "Accepted",   "Laptop",          "Dell Inspiron",    1,  500,  2, drv1, None,  2.5,
                 None, None, None),
                (niharika, "Pending",    "Accessories",     "Mouse & Mousepad", 2,  100,  1, None, None,  1.0,
                 None, None, None),
                (niharika, "Cancelled",  "Mobile",          "Old Nokia",        1,  200, 15, None, None,  0.2,
                 None, None, None),

                # ══ PRIYA MEHTA ══
                (priya,    "Recycled",   "Laptop",          "HP Pavilion",      1,  500, 20, drv1, fac2,  2.5,
                 {"metals": 1.5, "plastics": 0.8, "circuit_boards": 0.2}, 14,
                 "Laptop recycled; SSD data-wiped."),
                (priya,    "Recycled",   "Accessories",     "Earbuds",          2,  100, 15, drv1, fac2,  0.4,
                 {"metals": 0.15, "plastics": 0.2, "rubber": 0.05},        9,
                 "Earbuds — plastic separated from cables."),
                (priya,    "Completed",  "Large Appliances","TV",               1,  900, 12, drv2, fac1, 15.0,
                 {"metals": 7.0, "plastics": 6.5, "glass": 1.5},            6,
                 "TV panel and backlight separated."),
                (priya,    "In Transit", "Mobile",          "OnePlus",          1,  200,  4, drv2, None,  0.2,
                 None, None, None),
                (priya,    "Pending",    "Laptop",          "Lenovo Ideapad",   1,  500,  1, None, None,  2.5,
                 None, None, None),

                # ══ SURESH PATIL ══
                (suresh,   "Recycled",   "Large Appliances","Washing Machine",  1, 1050, 25, drv2, fac1, 15.0,
                 {"metals": 10.0, "plastics": 4.0, "rubber": 1.0},        18,
                 "Drum and motor recovered."),
                (suresh,   "Recycled",   "Mobile",          "Redmi Note",       2,  400, 18, drv1, fac2,  0.4,
                 {"metals": 0.2, "plastics": 0.15, "glass": 0.05},        11,
                 "2 mobiles — batteries separated."),
                (suresh,   "Completed",  "Accessories",     "Keyboard & Mouse", 1,   50, 10, drv1, fac1,  0.5,
                 {"metals": 0.2, "plastics": 0.25, "rubber": 0.05},        5,
                 "Plastics and metal keycaps separated."),
                (suresh,   "Processing", "Large Appliances","TV",               1,  900,  8, drv2, fac1, 15.0,
                 None, None, "Display panels being extracted."),
                (suresh,   "Pending",    "Mobile",          "Smartphone",       1,  200,  1, None, None,  0.2,
                 None, None, None),

                # ══ ADITYA RAO (new user) ══
                (aditya,   "Scheduled",  "Mobile",          "iPhone",           1,  200,  2, drv1, None,  0.2,
                 None, None, None),
                (aditya,   "Pending",    "Laptop",          "ASUS ROG",         1,  500,  0, None, None,  2.5,
                 None, None, None),

                # ══ KAVITHA NAIR ══
                (kavitha,  "Recycled",   "Mobile",          "Samsung Galaxy",   1,  200, 14, drv1, fac2,  0.2,
                 {"metals": 0.1, "plastics": 0.08, "glass": 0.02},         8,
                 "Phone recycled; data-wiped."),
                (kavitha,  "Completed",  "Accessories",     "Wireless Earbuds", 1,   50,  8, drv2, fac2,  0.5,
                 {"metals": 0.1, "plastics": 0.35, "rubber": 0.05},        3,
                 "Earbuds processed."),
                (kavitha,  "Pending",    "Large Appliances","Microwave",        1,  800,  0, None, None, 15.0,
                 None, None, None),
            ]

            # ── milestone stage mapping ────────────────────────────────────────
            MILESTONES = {
                "Recycled":   ["collected", "in_transport", "at_facility", "processing", "recycled"],
                "Completed":  ["collected", "in_transport", "at_facility", "processing", "recycled"],
                "Processing": ["collected", "in_transport", "at_facility", "processing"],
                "At Facility":["collected", "in_transport", "at_facility"],
                "In Transit": ["collected", "in_transport"],
                "Collected":  ["collected"],
                "Scheduled":  [],
                "Accepted":   [],
                "Pending":    [],
                "Cancelled":  [],
            }

            milestone_locations = {
                "collected":   "Customer location",
                "in_transport":"En route to recycling facility",
                "at_facility": "GreenCycle Hub, Koramangala, Bengaluru",
                "processing":  "Processing unit – GreenCycle Hub",
                "recycled":    "Recycled – GreenCycle Hub, Bengaluru",
            }
            milestone_notes = {
                "collected":   "Item collected from customer",
                "in_transport":"In transit to recycling facility",
                "at_facility": "Arrived at recycling facility; inventory logged",
                "processing":  "Disassembly and material separation in progress",
                "recycled":    "Successfully recycled – data destroyed, materials recovered",
            }
            all_stages = ["collected", "in_transport", "at_facility", "processing", "recycled"]

            req_objs = []
            for idx, row in enumerate(rows):
                (owner, status, category, sub_cat, qty, pts,
                 days_ago, drv, fac,
                 weight, mat, recycled_days, notes) = row

                created_dt = ago(days_ago)
                pref_date  = (datetime.utcnow() - timedelta(days=max(days_ago - 1, 0))).strftime("%Y-%m-%d")
                slot       = slots[idx % len(slots)]
                addr       = addrs[idx % len(addrs)]

                req = models.PickupRequest(
                    user_id                     = owner.id,
                    address                     = addr,
                    category                    = category,
                    sub_category                = sub_cat,
                    estimated_quantity          = qty,
                    estimated_points            = pts,
                    status                      = status,
                    preferred_date              = pref_date,
                    time_slot                   = slot,
                    recurring_plan              = "One Time",
                    assigned_driver_id          = drv.id if drv else None,
                    assigned_collection_point_id= fac.id if fac else None,
                    estimated_weight_kg         = weight,
                    material_breakdown          = mat,
                    collection_point_notes      = notes,
                    actual_quantity_collected   = qty if status in ("Recycled","Completed","Processing","At Facility","In Transit","Collected") else None,
                    submitted_at                = created_dt,
                    created_at                  = created_dt,
                )

                if status in ("Recycled", "Completed") and recycled_days is not None:
                    req.recycled_at    = ago(recycled_days)
                    req.disposal_date  = ago(recycled_days)

                db.add(req)
                req_objs.append((req, status, days_ago))

            db.flush()

            # ── milestones ────────────────────────────────────────────────────
            total_milestones = 0
            for req, status, days_ago in req_objs:
                stages = MILESTONES.get(status, [])
                for offset_i, stage in enumerate(stages):
                    # stage[0] happens 1 day after creation, each next stage 2 days later
                    stage_days = days_ago - 1 - offset_i * 2
                    ts = ago(max(stage_days, 0))
                    m = models.PickupMilestone(
                        request_id = req.id,
                        status     = stage,
                        timestamp  = ts,
                        location   = milestone_locations[stage],
                        notes      = milestone_notes[stage],
                        meta_data  = {"auto_seeded": True},
                    )
                    db.add(m)
                    total_milestones += 1

            db.commit()
            print(f"[3] Created {len(rows)} pickup requests + {total_milestones} milestones.")

        # ── 5. Promo codes ────────────────────────────────────────────────────
        promos = [
            ("WELCOME50",  "Welcome bonus — ₹50 off first pickup",            0,   50,  50.0, "cashback",        1000),
            ("REFER10",    "Referral reward — 10% off",                       10,    0,  10.0, "discount_percent", 5000),
            ("EARTH50",    "Earth Day special — ₹50 off",                      0,   50,  50.0, "cashback",          500),
            ("BULK20",     "Bulk pickup — 20% off for 3+ items",              20,    0,  20.0, "discount_percent",  200),
            ("CHAKRA50",   "Chakra launch — 50 bonus points",                  0,    0,  50.0, "discount_points",  9999),
            ("LAPTOP100",  "Laptop recycling special — ₹100 off",              0,  100, 100.0, "cashback",          300),
            ("NEWUSER25",  "New user — 25% off first pickup",                 25,    0,  25.0, "discount_percent",  100),
        ]
        created_promos = 0
        for code, desc, pct, rs, val, ptype, max_u in promos:
            if not db.query(models.PromoCode).filter(models.PromoCode.code == code).first():
                db.add(models.PromoCode(
                    code=code, description=desc,
                    discount_percent=pct, discount_rupees=rs,
                    value=val, type=ptype,
                    max_uses=max_u, current_uses=0,
                    uses_remaining=max_u, is_active=True,
                    expiry_date=datetime.utcnow() + timedelta(days=365),
                ))
                created_promos += 1
        db.commit()
        print(f"[4] Promo codes: {created_promos} created (existing ones kept).")

        # ── 6. Referrals ──────────────────────────────────────────────────────
        ref_defs = [
            (niharika, priya,   "completed", 500, ago(20), ago(18)),
            (niharika, suresh,  "completed", 500, ago(25), ago(22)),
            (priya,    aditya,  "activated", 250, ago(5),  None),
        ]
        created_refs = 0
        for referrer, referred, status, bonus, created_at, completed_at in ref_defs:
            exists = db.query(models.UserReferral).filter(
                models.UserReferral.referrer_id    == referrer.id,
                models.UserReferral.referred_user_id == referred.id,
            ).first()
            if not exists:
                db.add(models.UserReferral(
                    referrer_id        = referrer.id,
                    referred_user_id   = referred.id,
                    referral_code      = f"REF{referrer.id}{referred.id}",
                    status             = status,
                    bonus_points_awarded = bonus,
                    created_at         = created_at,
                    completed_at       = completed_at,
                ))
                created_refs += 1
        db.commit()
        print(f"[5] Referrals: {created_refs} created.")

        # ── 7. Notifications ──────────────────────────────────────────────────
        existing_notifs = db.query(models.Notification).count()
        if existing_notifs == 0:
            notif_defs = [
                (niharika, "status_update",  "in_app", "Pickup Scheduled ✓",
                 "Your Gaming Laptop pickup has been scheduled for tomorrow 10 AM.",
                 True,  ago(44)),
                (niharika, "reward",         "in_app", "500 Points Earned!",
                 "You earned 500 pts for recycling your Gaming Laptop. Keep it up!",
                 True,  ago(38)),
                (niharika, "status_update",  "in_app", "Refrigerator Recycled ♻️",
                 "Your Refrigerator has been successfully recycled at GreenCycle Hub.",
                 True,  ago(23)),
                (niharika, "reward",         "in_app", "1200 Points Credited!",
                 "1200 pts added to your account for recycling the Refrigerator.",
                 True,  ago(23)),
                (niharika, "status_update",  "in_app", "Driver En Route",
                 "Rajesh Kumar (KA05MN1234) is on the way to collect your Washing Machine.",
                 False, ago(6)),
                (niharika, "pickup_reminder","in_app", "Pickup Tomorrow – 10 AM",
                 "Your Smartphone pickup is scheduled for tomorrow. Please keep it ready.",
                 False, ago(2)),
                (priya,    "status_update",  "in_app", "TV Recycling Complete ✓",
                 "Your TV has been recycled. 900 pts have been credited to your account.",
                 True,  ago(6)),
                (priya,    "reward",         "in_app", "Referral Bonus — 250 pts!",
                 "Aditya Rao signed up using your referral code. 250 bonus pts incoming!",
                 False, ago(5)),
                (suresh,   "status_update",  "in_app", "Driver En Route",
                 "Mohammed Ali is 10 mins away to collect your Washing Machine.",
                 True,  ago(24)),
                (suresh,   "reward",         "in_app", "1050 Points Earned!",
                 "Your Washing Machine recycling is complete. 1050 pts credited!",
                 True,  ago(18)),
                (aditya,   "status_update",  "in_app", "Pickup Accepted",
                 "Your iPhone pickup has been accepted. Driver will arrive as scheduled.",
                 False, ago(1)),
                (kavitha,  "reward",         "in_app", "Points Earned — 200 + 50 pts",
                 "Your Samsung Galaxy and Earbuds recycling is complete. Total: 250 pts!",
                 True,  ago(3)),
            ]
            for user, ntype, channel, title, body, is_read, sent_at in notif_defs:
                db.add(models.Notification(
                    user_id=user.id, type=ntype, channel=channel,
                    title=title, message=body, body=body,
                    is_read=is_read, sent_at=sent_at,
                ))
            db.commit()
            print(f"[6] Notifications: {len(notif_defs)} created.")
        else:
            print(f"[6] Notifications skipped — {existing_notifs} already exist.")

        # ── 8. Payments (partial redemption history) ──────────────────────────
        existing_pay = db.query(models.Payment).count()
        if existing_pay == 0:
            pay_defs = [
                (niharika, "cashback", 50.0,  "completed", "TXN001", ago(30), {"points_redeemed": 500}),
                (niharika, "cashback", 110.0, "completed", "TXN002", ago(12), {"points_redeemed": 1100}),
                (priya,    "cashback",  90.0, "completed", "TXN003", ago(8),  {"points_redeemed": 900}),
                (suresh,   "cashback", 105.0, "completed", "TXN004", ago(6),  {"points_redeemed": 1050}),
            ]
            for user, ptype, amount, status, txn_id, completed_at, meta in pay_defs:
                db.add(models.Payment(
                    user_id=user.id, type=ptype,
                    amount_inr=amount, status=status,
                    razorpay_payment_id=txn_id,
                    razorpay_order_id=f"order_{txn_id}",
                    meta_data=meta,
                    created_at=completed_at, completed_at=completed_at,
                ))
            db.commit()
            print(f"[7] Payments: {len(pay_defs)} created.")
        else:
            print(f"[7] Payments skipped — {existing_pay} already exist.")

        # ── Summary ───────────────────────────────────────────────────────────
        req_total = db.query(models.PickupRequest).count()
        print(f"\n{'═'*60}")
        print("SEED COMPLETE")
        print(f"{'═'*60}")
        print(f"  Requests in DB : {req_total}")
        print(f"\nTest login credentials:")
        print("  Customer (heavy)   → 9999999999  Niharika Sharma   3350 pts")
        print("  Customer (medium)  → 9876543210  Priya Mehta       1500 pts")
        print("  Customer (medium)  → 9123456789  Suresh Patil      1500 pts")
        print("  Customer (new)     → 8765432109  Aditya Rao           0 pts")
        print("  Customer (light)   → 7654321098  Kavitha Nair       250 pts")
        print("  Driver 1           → 8888888888  Rajesh Kumar")
        print("  Driver 2           → 8765432108  Mohammed Ali")
        print("  Facility 1         → 7777777777  Amit Joshi / GreenCycle Hub")
        print("  Facility 2         → 7666666666  Preethi Reddy / EcoProcess Centre")
        print("  Admin (phone)      → 6666666666  Super Admin")
        print("  Admin (code)       → ECO-ADMIN-2024")

    except Exception as e:
        print(f"\nERROR: {e}")
        import traceback; traceback.print_exc()
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    seed()
