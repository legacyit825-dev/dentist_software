from datetime import datetime, time, timedelta
from decimal import Decimal

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.appointments.models import Appointment, QueueEntry
from apps.billing.models import Invoice, Payment
from apps.clinics.models import Clinic
from apps.inventory.models import InventoryItem
from apps.notifications.services.notifications import notify
from apps.patients.models import Patient
from apps.records.models import Visit
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Role, User


class DashboardApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.user = User.objects.create_user(
            "admin@alpha.test",
            "pw",
            name="Clinic Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.patient = Patient.objects.create(
            clinic=self.clinic,
            first_name="John",
        )
        self.patient2 = Patient.objects.create(
            clinic=self.clinic,
            first_name="Jane",
        )

        self.today = timezone.localdate()
        self.morning = timezone.make_aware(
            datetime.combine(self.today, time(9, 0))
        )
        self.appointment = Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.user,
            status=Appointment.Status.COMPLETED,
            starts_at=self.morning,
            ends_at=self.morning + timedelta(minutes=30),
        )
        Visit.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.user,
            visit_date=self.today,
        )
        QueueEntry.objects.create(
            clinic=self.clinic,
            patient=self.patient2,
            queue_date=self.today,
        )
        InventoryItem.objects.create(
            clinic=self.clinic,
            name="Gloves",
            quantity=0,
            reorder_level=5,
        )
        notify(self.user, title="Welcome")

        invoice = Invoice.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            issued_on=self.today,
        )
        invoice.total = Decimal("150.00")
        invoice.save(update_fields=["total", "updated_at"])
        Payment.objects.create(
            clinic=self.clinic,
            invoice=invoice,
            amount=Decimal("100.00"),
            paid_at=timezone.now(),
        )

        self.client.force_authenticate(user=self.user)

    def _subscribe(self, slug):
        return Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug=slug),
            starts_on=self.today,
        )

    def test_summary_hides_financials_without_reports_plan(self):
        response = self.client.get("/v1/dashboard/summary/")
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertEqual(data["appointments_today"], 1)
        self.assertEqual(data["appointments_completed_today"], 1)
        self.assertEqual(data["patients_seen_today"], 1)
        self.assertEqual(data["total_active_patients"], 2)
        self.assertEqual(data["queue_waiting"], 1)
        self.assertEqual(data["low_stock_items"], 1)
        self.assertEqual(data["unread_notifications"], 1)
        self.assertIsNone(data["revenue_today"])
        self.assertIsNone(data["outstanding_balance"])
        self.assertEqual(data["plan"]["reports_level"], "none")

    def test_summary_shows_financials_with_revenue_plan(self):
        self._subscribe("pro")
        response = self.client.get("/v1/dashboard/summary/")
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertEqual(data["revenue_today"], "100.00")
        self.assertEqual(data["revenue_month"], "100.00")
        self.assertEqual(data["outstanding_balance"], "50.00")
        self.assertEqual(data["plan"]["reports_level"], "revenue")

    def test_revenue_requires_reports_plan(self):
        denied = self.client.get("/v1/dashboard/revenue/")
        self.assertEqual(denied.status_code, 403)

        self._subscribe("basic")
        denied = self.client.get("/v1/dashboard/revenue/")
        self.assertEqual(denied.status_code, 403)

        self._subscribe("premium")
        allowed = self.client.get("/v1/dashboard/revenue/?period=daily")
        self.assertEqual(allowed.status_code, 200)
        self.assertEqual(allowed.data["total"], "100.00")
        self.assertEqual(allowed.data["from"], (self.today - timedelta(days=29)).isoformat())
        self.assertEqual(allowed.data["to"], self.today.isoformat())

    def test_revenue_monthly_period(self):
        self._subscribe("pro")
        response = self.client.get("/v1/dashboard/revenue/?period=monthly")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["period"], "monthly")
        self.assertEqual(response.data["total"], "100.00")
        self.assertEqual(
            response.data["series"][0]["period"],
            self.today.strftime("%Y-%m"),
        )

    def test_invalid_period_is_rejected(self):
        self._subscribe("pro")
        response = self.client.get("/v1/dashboard/revenue/?period=yearly")
        self.assertEqual(response.status_code, 400)

    def test_appointment_overview(self):
        self._subscribe("pro")
        later = self.morning + timedelta(hours=1)
        Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient2,
            dentist=self.user,
            status=Appointment.Status.BOOKED,
            starts_at=later,
            ends_at=later + timedelta(minutes=30),
        )

        response = self.client.get("/v1/dashboard/appointments/")
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertEqual(data["total"], 2)
        self.assertEqual(data["by_status"]["completed"], 1)
        self.assertEqual(data["by_status"]["booked"], 1)
        self.assertEqual(data["by_dentist"][0]["count"], 2)
        self.assertEqual(len(data["upcoming"]), 1)
        self.assertEqual(data["upcoming"][0]["status"], "booked")

    def test_patient_overview(self):
        self._subscribe("pro")
        response = self.client.get("/v1/dashboard/patients/?period=daily")
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertEqual(data["total"], 2)
        self.assertEqual(data["series"][0]["count"], 2)
        self.assertEqual(data["series"][0]["period"], self.today.isoformat())

    def test_advanced_dashboard_requires_plan(self):
        for path in (
            "/v1/dashboard/appointments/",
            "/v1/dashboard/patients/",
        ):
            self.assertEqual(self.client.get(path).status_code, 403)

        self._subscribe("basic")
        self.assertEqual(
            self.client.get("/v1/dashboard/appointments/").status_code,
            403,
        )

        self._subscribe("pro")
        self.assertEqual(
            self.client.get("/v1/dashboard/appointments/").status_code,
            200,
        )

    def test_dashboard_is_clinic_scoped(self):
        other_clinic = Clinic.objects.create(name="Beta Dental")
        outsider = User.objects.create_user(
            "admin@beta.test",
            "pw",
            name="Other",
            clinic=other_clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.client.force_authenticate(user=outsider)

        response = self.client.get("/v1/dashboard/summary/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["appointments_today"], 0)
        self.assertEqual(response.data["total_active_patients"], 0)
