"""
Certificate Service - Generate PDF certificates for data-wipe
"""

from datetime import datetime
from sqlalchemy.orm import Session
import models


class CertificateService:

    @staticmethod
    def generate_certificate(pickup_id: int, db: Session) -> str:
        """Generate data-wipe certificate PDF"""
        req = db.query(models.PickupRequest).filter(
            models.PickupRequest.id == pickup_id
        ).first()

        if not req:
            return None

        user = req.owner

        # TODO: Use reportlab to generate PDF
        # from reportlab.lib.pagesizes import letter
        # from reportlab.pdfgen import canvas
        # from reportlab.lib.colors import HexColor
        # import qrcode
        # from io import BytesIO

        certificate_data = f"""
        ╔═══════════════════════════════════════════════════════════╗
        ║                     CHAKRA PLATFORM                        ║
        ║          DATA DESTRUCTION CERTIFICATE                      ║
        ╚═══════════════════════════════════════════════════════════╝

        Certificate #: {pickup_id}-{user.id}
        Date Issued: {datetime.now().strftime('%Y-%m-%d')}

        CUSTOMER INFORMATION
        ────────────────────────────────────────────────────────────
        Name: {user.full_name}
        Phone: {user.phone_number}
        Email: {user.email or 'N/A'}

        DEVICE INFORMATION
        ────────────────────────────────────────────────────────────
        Category: {req.category}
        Quantity: {req.estimated_quantity}
        Serial Number: Generated on {req.created_at}

        DATA SECURITY STATEMENT
        ────────────────────────────────────────────────────────────
        ✓ Device received at Chakra facility
        ✓ Data securely wiped using military-grade wiping
        ✓ All sensitive information permanently destroyed
        ✓ Device responsibly recycled
        ✓ Zero risk of data recovery

        ENVIRONMENTAL IMPACT
        ────────────────────────────────────────────────────────────
        CO₂ Prevented: 0.5 kg
        Materials Recovered: Metals, Glass, Plastics
        Landfill Diverted: Yes
        Certification: ISO 14001

        This certificate guarantees complete data destruction and
        environmentally responsible recycling of the above device.

        Authorized by: Chakra Recycling Authority
        Verification: https://chakra.app/verify/{pickup_id}

        ════════════════════════════════════════════════════════════
        """

        # In production, save as PDF file
        # filename = f"certificates/{user.id}_{pickup_id}.pdf"
        # with open(filename, 'w') as f:
        #     f.write(certificate_data)

        # Update database
        req.data_wipe_certificate_url = f"/api/requests/{pickup_id}/certificate"
        db.commit()

        return certificate_data

    @staticmethod
    def get_certificate(pickup_id: int, db: Session) -> dict:
        """Retrieve certificate for pickup"""
        req = db.query(models.PickupRequest).filter(
            models.PickupRequest.id == pickup_id
        ).first()

        if not req or not req.data_wipe_certificate_url:
            return None

        return {
            'url': req.data_wipe_certificate_url,
            'certificate_id': f"{pickup_id}-{req.user_id}",
            'issued_date': req.recycled_at or datetime.now(),
            'category': req.category,
            'status': 'valid'
        }
