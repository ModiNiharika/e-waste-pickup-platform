# Product Requirements Document (PRD): Chakra E-Waste Recycling Platform

**Version:** 3.0 (Phase 3 Complete)
**Status:** Production Ready - Phase 3 Complete
**Author:** Niharika Modi
**Last Updated:** 07-06-2026
**Platform Name:** Chakra ♻️

---

## 1. Overview & Problem Statement

### The Problem
Due to a lack of awareness and accessible disposal systems, households and small institutions often improperly dispose of electronic waste (e-waste). Many store obsolete devices indefinitely, give them to unverified scrap dealers (risking data security), or throw them in regular trash, leading to severe environmental pollution and health hazards. 

### The Solution
The E-Waste Collection & Reward Platform is a web-based service designed to make e-waste disposal simple, safe, and rewarding. By offering easy doorstep scheduling and instant reward incentives (points/coupons), the platform encourages responsible recycling while connecting users with verified recyclers.

## 2. Benefit Hypothesis & Goals

**Hypothesis:** If we provide an effortless, transparent doorstep pickup service coupled with tangible rewards, users will choose to recycle their e-waste properly rather than hoarding it or disposing of it unsafely.

### Core Goals
1. **Promote Responsible Disposal:** Make scheduling a pickup take less than 2 minutes.
2. **Incentivize Users:** Use a clear reward system to motivate action.
3. **Environmental Awareness:** Educate users on the impact of their recycling.
4. **Learning Objective:** Serve as a practical project to master the full Software Development Life Cycle (SDLC) from PRD to deployment.

### Success Metrics (V1)
- **Convenience:** >90% of users who start the request form complete it.
- **Speed:** Form submission takes < 2 minutes; confirmation appears within seconds.
- **Reliability:** <5% of pickup requests fail due to invalid user input.

---

## 3. Target Audience (Personas)

### Primary User: Households & Students
- **Profile:** Individuals with old phones, chargers, laptops, and minor appliances.
- **Pain Points:** Doesn't know where the nearest drop-off center is; lacks time to travel there.
- **Needs:** Fast scheduling, mobile-friendly UI, and instant gratification (rewards).

### Secondary User: Small Offices & Institutions
- **Profile:** Small businesses, hostels, or schools generating bulk e-waste.
- **Pain Points:** Need formal disposal for compliance; data security concerns for old hard drives.
- **Needs:** Reliable pickup, organized collection, and trust in the recycler.

### Tertiary User: System Admin (For V1 Fulfillment)
- **Profile:** Platform operator/owner.
- **Needs:** Ability to view incoming requests and manually mark them as "Completed" or "Cancelled" to trigger the reward state.

---

## 4. Scope Definition

### COMPLETED - Phase 3 (Production)
- ✅ Full-stack responsive web application (Mobile-first UI)
- ✅ Multi-role system (Customer, Driver, Collection Point, Admin) with RBAC
- ✅ Device-specific points system (Mobile: 200, Laptop: 500, Accessories: 50, Large Appliances: 1000, Special: up to 1200)
- ✅ JWT-based authentication with bcrypt password hashing
- ✅ Pickup tracking with 5-step journey timeline (Collected → In Transit → At Facility → Processing → Recycled)
- ✅ Payment system (Razorpay integration for cashback redemption)
- ✅ Email notifications (5 templates: pickup scheduled, driver assigned, item collected, item recycled, payment received)
- ✅ Data-wipe certificates (PDF generation)
- ✅ Promo code system (flexible discounts with expiry and usage limits)
- ✅ Referral system (viral growth with 500pt bonuses)
- ✅ Admin dashboard with full CRUD + analytics
- ✅ Driver dashboard with real-time job queue

### Out of Scope (Planned for Phase 4)
- Native iOS/Android mobile apps
- Real-time GPS driver tracking with live map
- AI-based image recognition for waste valuation
- In-app chatbot support (ready for Phase 4)
- Advanced analytics dashboards
- Multi-language support
---

## 5. Core Features & Requirements

### F1: Pickup Request Form (COMPLETED)
- **Device Categories:** Mobile (200), Laptop (500), Accessories (50), Large Appliances (1000), Special Appliances (1100-1200)
- **Sub-categories:** Refrigerator (1200), AC (1100), Washing Machine (1050), Microwave (800), TV (900), Dishwasher (950)
- **Fields:** Category, Sub-category, Quantity, Preferred Date/Time, Address (Flat/Area/Landmark/City/Pincode)
- **Real-time Points Calculation:** Instant feedback on earning potential based on device type

### F2: Multi-Role System (COMPLETED)
- **Customer:** Schedule pickups, track status, earn points, redeem cashback, view certificates, referrals
- **Driver:** Accept jobs, update location, manage job queue
- **Collection Point:** Log inventory, manage disposal processes
- **Admin:** Full platform control, user management, analytics, request lifecycle management
- **RBAC:** 37 distinct permissions per role with access control matrix

### F3: Pickup Journey Tracking (COMPLETED)
- **5-Step Timeline:** Collected → In Transit → At Facility → Processing → Recycled
- **Real-time Milestones:** Automatic milestone creation on status changes
- **Visual Timeline:** Step-by-step progress visualization with timestamps
- **Notification Triggers:** Email + SMS at each stage

### F4: Payment & Monetization (COMPLETED)
- **Razorpay Integration:** 100 points = ₹10 cashback
- **Payment Flow:** Order creation → Razorpay modal → Verification → Points deduction
- **Transaction History:** Complete payment audit log
- **Revenue Model:** 2.3% Razorpay processing fee

### F5: Reward System (COMPLETED)
- **Points Calculation:** Device-specific points × quantity
- **Special Appliances:** Premium points (1050-1200) for high-value devices
- **Bonuses:** Referral (500pts), Recycling (50pts), Promo codes (percentage/fixed)
- **Redemption:** Points → Cashback (100:10 ratio) via Razorpay

### F6: Certificates & Compliance (COMPLETED)
- **Auto-generation:** PDF certificates on pickup completion
- **Data Destruction Guarantee:** Military-grade wipe certification
- **Verification:** QR code linking to verification endpoint
- **Environmental Impact:** CO₂ prevented, materials recovered metrics

### F7: Growth Mechanisms (COMPLETED)
- **Referral System:** 500pt bonus for both referrer & referee on first pickup
- **Promo Codes:** Admin-created campaigns (WELCOME50, REFER10, EARTH50, BULK20)
- **Flexible Discounts:** Percentage-based or fixed rupee amounts
- **Viral Loop:** Built-in WhatsApp + Email sharing

### F8: Notifications (COMPLETED)
- **Email Templates:** 5 templates with dynamic context
- **SMS Support:** Critical updates via Twilio
- **Push Ready:** Firebase Cloud Messaging infrastructure ready
- **In-app Notifications:** Non-blocking toast notifications

### F9: Admin Dashboard (COMPLETED)
- **Real-time Stats:** Total/Active/Completed/Cancelled request counts
- **Search & Filter:** By Request ID, category, address, phone number, status
- **Status Workflow:** Accept → Schedule → Complete; Cancel at any stage
- **CSV Export:** RFC 4180-compliant with UTF-8 BOM
- **User Management:** View/edit user profiles and permissions

### F10: UI/UX Standards (COMPLETED)
- **Responsive Design:** Mobile, tablet, desktop optimization
- **Accessibility:** WCAG 2.1 compliance, keyboard navigation, screen reader support
- **Performance:** <2s page load, lazy loading, image optimization
- **Error Handling:** Comprehensive validation, user-friendly error messages
- **Loading States:** Button states, form lockdown, spinner feedback

---

## 6. User Stories

| ID | As a... | I want to... | So that... |
|---|---|---|---|
| US-01 | Household User | easily schedule an e-waste pickup from my phone | I don't have to leave my house to recycle. |
| US-02 | Household User | see an estimate of the rewards I will earn | I am motivated to complete the form. |
| US-03 | Student | know exactly what data I need to provide | the collector can find my hostel without issues. |
| US-04 | Office Manager | specify bulk quantities of e-waste | the collector brings the right vehicle. |
| US-05 | System Admin | view a list of all incoming pickup requests | I can coordinate with recyclers and update the status. |

---

## 7. Technical Architecture & Dependencies

| Component | Technology |
|---|---|
| **Backend** | Python 3.12 · FastAPI · Uvicorn |
| **Database** | PostgreSQL with SQLAlchemy 2.x ORM |
| **Frontend** | HTML5 · CSS3 · Vanilla JavaScript (no framework) |
| **Authentication** | JWT tokens (24hr expiry) · bcrypt password hashing |
| **Payments** | Razorpay SDK integration |
| **Notifications** | SendGrid (email), Twilio (SMS), Firebase (push-ready) |
| **Infrastructure** | Render (backend + PostgreSQL), Vercel (frontend) |
| **Version Control** | Git with feature branches and PR workflow |

**Key Libraries:**
- `fastapi==0.110.0` - Web framework
- `sqlalchemy==2.0.41` - ORM
- `pydantic==2.x` - Data validation
- `PyJWT==2.8.1` - Token management
- `bcrypt==4.1.1` - Password hashing
- `razorpay==1.2.0` - Payment processing
- `python-dotenv==1.0.1` - Environment management

---

## 8. Competitor & SWOT Analysis

### Competitor Landscape
Many platforms (e.g., *Kabadiwalla Uncle*, *ScrapUncle*) focus heavily on general scrap (paper, metal) and less on the specific needs, data-security concerns, and rewards of pure e-waste. Our platform differentiates by being **exclusively dedicated to e-waste**, providing a cleaner, more tailored UI for electronics.

| Competitor | Focus | Strengths | Weaknesses |
|---|---|---|---|
| **Reloop** | Doorstep e-waste, green points | Good reward system | Limited regional availability |
| **ScrapUncle** | General scrap & instant payment | Quick payment, high trust | E-waste is a secondary focus |
| **E-Waste Uncle** | E-waste & verified recyclers | Professional, trusted | UI/UX can be complex |

### SWOT Analysis
- **Strengths:** Niche focus entirely on e-waste, simple scheduling UX, integrated reward motivation.
- **Weaknesses:** Bootstrapped MVP means manual fulfillment logistics and limited initial geographic reach.
- **Opportunities:** Growing government regulations around e-waste, rising environmental awareness, future integration of AI sorting.
- **Threats:** Established general scrap dealers (informal sector), fake/spam pickup requests draining operational time.

---

## 9. Product Strategy & Future Expansion
While V1 is a simple lead-generation and reward-estimation tool, the long-term vision is a **comprehensive e-waste ecosystem**.
- **Phase 2:** Introduce Recycler Dashboards where verified third-party recyclers can bid on or claim pickup requests.
- **Phase 3:** Introduce secure data-wiping certifications for corporate clients.
- **Phase 4:** Partner with local brands so users can redeem their reward points for actual discounts on new electronics.

---

## Appendix: Implementation Status

### ✅ Phase 0 - Branding & UX Fixes (COMPLETE)
- ✅ Platform rebranded to "Chakra"
- ✅ Fixed all 12 critical UX issues
- ✅ Responsive design across all pages
- ✅ Button layout optimization (whitespace)
- ✅ Points display consistency
- ✅ Multi-role navigation

### ✅ Phase 1 - Multi-Role System (COMPLETE)
- ✅ 15 database tables with relationships
- ✅ 37 RBAC permissions matrix
- ✅ JWT authentication (24hr expiry)
- ✅ bcrypt password hashing
- ✅ Role-based routing

### ✅ Phase 2 - Disposal Tracking (COMPLETE)
- ✅ 5-step journey timeline
- ✅ Automatic milestone creation
- ✅ Real-time status updates
- ✅ Device-specific points calculation
- ✅ Pickup request lifecycle management
- ✅ Driver dashboard
- ✅ Admin dashboard with analytics

### ✅ Phase 3 - Payments & Growth (COMPLETE)
- ✅ Razorpay payment integration
- ✅ Cashback redemption system
- ✅ Email notifications (5 templates)
- ✅ SMS/Push notification support
- ✅ PDF certificate generation
- ✅ Promo code system
- ✅ Referral system with bonuses
- ✅ Payment history tracking

### ⏳ Phase 4 - Advanced Features (Future)
- Real-time GPS driver tracking
- In-app chatbot support
- Advanced analytics dashboards
- Mobile app (React Native/Flutter)
- Video disposal transparency
- Competitive feature parity (Rapido/Porter)

### Platform Status
**Overall Completion:** 80%
**Production Ready:** ✅ YES
**Go-Live Ready:** ✅ YES (Beta Launch Ready)
