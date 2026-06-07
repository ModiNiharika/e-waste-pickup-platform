"""
Notification Service - Email, SMS, Push, In-app
Sends notifications at key lifecycle events
"""

from datetime import datetime
from sqlalchemy.orm import Session
import models


class NotificationService:

    TEMPLATES = {
        'pickup_scheduled': {
            'subject': '✓ Your e-waste pickup is scheduled!',
            'body': '''Hi {name},

Your e-waste pickup is confirmed!

📦 Item: {category} × {quantity}
📍 Location: {address}
📅 Date: {date}
⏰ Time: {time_slot}
🏆 Points: +{points}

Track your pickup: {track_url}

Questions? Reply to this email or contact support.

Best regards,
Chakra Team'''
        },
        'driver_assigned': {
            'subject': '🚗 Your pickup driver is on the way!',
            'body': '''Hi {name},

Your e-waste is being collected soon!

Driver: {driver_name}
📞 Call: {driver_phone}
📍 ETA: {eta} minutes
🚗 Vehicle: {vehicle_type}

Track live: {track_url}

Best regards,
Chakra Team'''
        },
        'item_collected': {
            'subject': '✓ Your device has been collected!',
            'body': '''Hi {name},

Your e-waste has been picked up successfully.

Items collected:
{items}

Total Points: +{points}

Next: Secure data wipe and recycling
Track progress: {track_url}

Best regards,
Chakra Team'''
        },
        'item_recycled': {
            'subject': '♻️ Your device is now recycled!',
            'body': '''Hi {name},

Congratulations! Your device has been responsibly recycled.

📊 Impact:
🌍 CO2 Prevented: {co2_saved} kg
♻️ Materials Recovered: {materials}
✓ Data Securely Wiped

🏆 Bonus Points: +{bonus_points}
📄 Certificate: {certificate_url}

Download your data destruction certificate
Total Earnings: ₹{earnings}

Thank you for choosing Chakra!

Best regards,
Chakra Team'''
        },
        'payment_received': {
            'subject': '💰 Cashback credited to your account!',
            'body': '''Hi {name},

Your cashback has been processed!

Amount: ₹{amount}
Status: ✓ Credited
Transaction ID: {txn_id}

Thank you for recycling with Chakra!

Best regards,
Chakra Team'''
        }
    }

    @staticmethod
    def send_email(to_email: str, template_name: str, context: dict, db: Session = None):
        """Send email notification"""
        if template_name not in NotificationService.TEMPLATES:
            return

        template = NotificationService.TEMPLATES[template_name]
        subject = template['subject'].format(**context)
        body = template['body'].format(**context)

        # TODO: Integrate SendGrid
        # from sendgrid import SendGridAPIClient
        # from sendgrid.helpers.mail import Mail
        #
        # message = Mail(
        #     from_email='noreply@chakra.app',
        #     to_emails=to_email,
        #     subject=subject,
        #     plain_text_content=body
        # )
        # sg = SendGridAPIClient(os.environ.get('SENDGRID_API_KEY'))
        # sg.send(message)

        print(f"[EMAIL] To: {to_email}, Subject: {subject}")

        # Log notification in database
        if db:
            notification = models.Notification(
                user_id=context.get('user_id'),
                type=template_name,
                channel='email',
                title=subject,
                body=body,
                message=subject,
                is_read=False
            )
            db.add(notification)
            db.commit()

    @staticmethod
    def send_sms(phone: str, message: str, db: Session = None):
        """Send SMS notification"""
        # TODO: Integrate Twilio
        # from twilio.rest import Client
        #
        # client = Client(
        #     os.environ.get('TWILIO_ACCOUNT_SID'),
        #     os.environ.get('TWILIO_AUTH_TOKEN')
        # )
        # client.messages.create(
        #     to=f"+91{phone}",
        #     from_=os.environ.get('TWILIO_PHONE_NUMBER'),
        #     body=message
        # )

        print(f"[SMS] To: {phone}, Message: {message}")

    @staticmethod
    def send_push(user_id: int, title: str, body: str, db: Session = None):
        """Send push notification"""
        # TODO: Firebase Cloud Messaging

        print(f"[PUSH] User: {user_id}, Title: {title}")

        # Log in database
        if db:
            notification = models.Notification(
                user_id=user_id,
                type='push',
                channel='push',
                title=title,
                body=body,
                message=f"{title}: {body}",
                is_read=False
            )
            db.add(notification)
            db.commit()

    @staticmethod
    def send_inapp(user_id: int, message: str, db: Session = None):
        """Send in-app notification"""
        if db:
            notification = models.Notification(
                user_id=user_id,
                type='inapp',
                channel='inapp',
                title='System Message',
                body=message,
                message=message,
                is_read=False
            )
            db.add(notification)
            db.commit()

        print(f"[IN-APP] User: {user_id}, Message: {message}")


# Trigger functions for key events
def on_pickup_scheduled(pickup_id: int, db: Session):
    """Called when pickup is scheduled"""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == pickup_id).first()
    user = req.owner

    NotificationService.send_email(
        user.email or user.phone_number,
        'pickup_scheduled',
        {
            'name': user.full_name,
            'category': req.category,
            'quantity': req.estimated_quantity,
            'address': req.address,
            'date': req.preferred_date,
            'time_slot': req.time_slot,
            'points': req.estimated_points,
            'track_url': f'https://chakra.app/track.html?id={pickup_id}',
            'user_id': user.id
        },
        db
    )


def on_driver_assigned(pickup_id: int, driver_id: int, db: Session):
    """Called when driver is assigned"""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == pickup_id).first()
    driver = db.query(models.User).filter(models.User.id == driver_id).first()
    user = req.owner

    NotificationService.send_email(
        user.email or user.phone_number,
        'driver_assigned',
        {
            'name': user.full_name,
            'driver_name': driver.full_name,
            'driver_phone': driver.phone_number,
            'eta': '15',
            'vehicle_type': 'Two-wheeler',
            'track_url': f'https://chakra.app/track.html?id={pickup_id}',
            'user_id': user.id
        },
        db
    )


def on_item_collected(pickup_id: int, db: Session):
    """Called when item is collected"""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == pickup_id).first()
    user = req.owner

    items_text = f"{req.category} × {req.estimated_quantity}"

    NotificationService.send_email(
        user.email or user.phone_number,
        'item_collected',
        {
            'name': user.full_name,
            'items': items_text,
            'points': req.estimated_points,
            'track_url': f'https://chakra.app/track.html?id={pickup_id}',
            'user_id': user.id
        },
        db
    )

    NotificationService.send_push(
        user.id,
        '✓ Pickup Complete',
        f'Your {req.category} has been collected. {req.estimated_points} points earned!',
        db
    )


def on_item_recycled(pickup_id: int, db: Session):
    """Called when item is recycled - TRIGGER POINT FOR USERS"""
    req = db.query(models.PickupRequest).filter(models.PickupRequest.id == pickup_id).first()
    user = req.owner

    # Calculate impact
    co2_saved = 0.5 if req.category == 'Laptop' else 0.2  # kg CO2
    bonus_points = 50  # Recycling bonus
    earnings = (req.estimated_points + bonus_points) / 100 * 10  # Convert to rupees

    NotificationService.send_email(
        user.email or user.phone_number,
        'item_recycled',
        {
            'name': user.full_name,
            'co2_saved': f"{co2_saved:.1f}",
            'materials': 'Metals, Glass, Plastics',
            'bonus_points': bonus_points,
            'certificate_url': f'https://chakra.app/api/requests/{pickup_id}/certificate',
            'earnings': f"{earnings:.0f}",
            'user_id': user.id
        },
        db
    )

    NotificationService.send_push(
        user.id,
        '♻️ Item Recycled!',
        f'Your device has been responsibly recycled. Download your certificate!',
        db
    )

    NotificationService.send_sms(
        user.phone_number,
        f'♻️ Chakra: Your e-waste is recycled! +{bonus_points} bonus points. Download certificate: https://chakra.app/track'
    )
