from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from apps.billing.models import Invoice, Payment
from apps.clinics.models import Clinic
from apps.notifications.models import Notification
from apps.patients.models import Patient
from apps.services.models import Service
from apps.users.models import Role, User


class BillingApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.receptionist = User.objects.create_user(
            "front@alpha.test",
            "pw",
            name="Front Desk",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        self.admin = User.objects.create_user(
            "admin@alpha.test",
            "pw",
            name="Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.patient = Patient.objects.create(
            clinic=self.clinic,
            first_name="John",
        )
        self.service = Service.objects.create(
            clinic=self.clinic,
            name="Cleaning",
            price=Decimal("100.00"),
            duration_minutes=30,
        )
        self.client.force_authenticate(user=self.receptionist)

    def _create_invoice(self, **overrides):
        payload = {
            "patient": self.patient.pk,
            "items": [
                {
                    "service": self.service.pk,
                    "quantity": 2,
                }
            ],
        }
        payload.update(overrides)
        return self.client.post("/v1/billing/", payload, format="json")

    def test_create_invoice_computes_totals(self):
        response = self._create_invoice()
        self.assertEqual(response.status_code, 201)
        invoice = Invoice.objects.get()
        self.assertEqual(invoice.invoice_number, "INV-0001")
        self.assertEqual(invoice.slug, "inv-0001")
        self.assertEqual(invoice.subtotal, Decimal("200.00"))
        self.assertEqual(invoice.total, Decimal("200.00"))
        self.assertEqual(invoice.status, "draft")
        self.assertEqual(invoice.items.get().line_total, Decimal("200.00"))
        self.assertEqual(response.data["balance"], "200.00")

    def test_issue_and_discount_tax(self):
        response = self._create_invoice(discount="20.00", tax="10.00")
        self.assertEqual(response.status_code, 201)
        invoice = Invoice.objects.get()
        self.assertEqual(invoice.total, Decimal("190.00"))

        issued = self.client.post(
            f"/v1/billing/{invoice.pk}/issue/",
            format="json",
        )
        self.assertEqual(issued.status_code, 200)
        invoice.refresh_from_db()
        self.assertEqual(invoice.status, "issued")

    def test_issue_and_payment_notify_admins(self):
        self._create_invoice()
        invoice = Invoice.objects.get()
        self.client.post(f"/v1/billing/{invoice.pk}/issue/", format="json")
        self.assertEqual(
            Notification.objects.filter(
                user=self.admin,
                type=Notification.Type.SYSTEM,
            ).count(),
            1,
        )

        payment = self.client.post(
            "/v1/billing/payments/",
            {"invoice": invoice.pk, "amount": "50.00", "method": "cash"},
            format="json",
        )
        self.assertEqual(payment.status_code, 201)
        self.assertEqual(
            Notification.objects.filter(
                user=self.admin,
                type=Notification.Type.PAYMENT,
            ).count(),
            1,
        )

        self.client.post(
            f"/v1/billing/payments/{payment.data['id']}/void/",
            format="json",
        )
        self.assertEqual(
            Notification.objects.filter(
                user=self.admin,
                type=Notification.Type.PAYMENT,
            ).count(),
            2,
        )

    def test_payments_update_invoice_status(self):
        self._create_invoice()
        invoice = Invoice.objects.get()
        self.client.post(f"/v1/billing/{invoice.pk}/issue/", format="json")

        partial = self.client.post(
            "/v1/billing/payments/",
            {"invoice": invoice.pk, "amount": "50.00", "method": "cash"},
            format="json",
        )
        self.assertEqual(partial.status_code, 201)
        invoice.refresh_from_db()
        self.assertEqual(invoice.paid_amount, Decimal("50.00"))
        self.assertEqual(invoice.status, "partially_paid")

        final = self.client.post(
            "/v1/billing/payments/",
            {"invoice": invoice.pk, "amount": "150.00", "method": "card"},
            format="json",
        )
        self.assertEqual(final.status_code, 201)
        invoice.refresh_from_db()
        self.assertEqual(invoice.paid_amount, Decimal("200.00"))
        self.assertEqual(invoice.status, "paid")
        self.assertEqual(invoice.balance, Decimal("0.00"))

        payment = Payment.objects.order_by("-amount").first()
        voided = self.client.post(
            f"/v1/billing/payments/{payment.pk}/void/",
            format="json",
        )
        self.assertEqual(voided.status_code, 200)
        invoice.refresh_from_db()
        self.assertEqual(invoice.paid_amount, Decimal("50.00"))
        self.assertEqual(invoice.status, "partially_paid")

        refunded = self.client.post(
            f"/v1/billing/payments/{payment.pk}/refund/",
            format="json",
        )
        self.assertEqual(refunded.status_code, 400)

    def test_cancel_and_no_delete(self):
        self._create_invoice()
        invoice = Invoice.objects.get()

        deleted = self.client.delete(f"/v1/billing/{invoice.pk}/")
        self.assertEqual(deleted.status_code, 405)

        cancelled = self.client.post(
            f"/v1/billing/{invoice.pk}/cancel/",
            format="json",
        )
        self.assertEqual(cancelled.status_code, 200)
        invoice.refresh_from_db()
        self.assertEqual(invoice.status, "cancelled")

    def test_cannot_pay_cancelled_invoice(self):
        self._create_invoice()
        invoice = Invoice.objects.get()
        self.client.post(f"/v1/billing/{invoice.pk}/cancel/", format="json")

        response = self.client.post(
            "/v1/billing/payments/",
            {"invoice": invoice.pk, "amount": "10.00"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_invoices_are_clinic_scoped(self):
        self._create_invoice()
        other_clinic = Clinic.objects.create(name="Beta Dental")
        outsider = User.objects.create_user(
            "front@beta.test",
            "pw",
            name="Other",
            clinic=other_clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        self.client.force_authenticate(user=outsider)

        response = self.client.get("/v1/billing/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)
