"""Tests for cross-cutting middleware and permission behaviour."""

from io import StringIO

from django.conf import settings
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.appointments.models import Appointment, QueueEntry
from apps.billing.models import Invoice, Payment
from apps.clinics.models import Clinic
from apps.inventory.models import InventoryItem
from apps.patients.models import Patient
from apps.records.models import Prescription, Visit
from apps.services.models import Service
from apps.subscriptions.models import Plan, Subscription
from apps.treatments.models import Treatment
from apps.users.models import Permission, Role, User


class CorsHeaderTests(TestCase):
    def test_allowed_origin_is_permitted(self):
        origin = settings.CORS_ALLOWED_ORIGINS[0]
        response = self.client.options(
            "/v1/users/auth/login/",
            HTTP_ORIGIN=origin,
            HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
        )
        self.assertEqual(
            response["Access-Control-Allow-Origin"],
            origin,
        )

    def test_disallowed_origin_gets_no_header(self):
        response = self.client.get(
            "/v1/users/auth/me/",
            HTTP_ORIGIN="http://evil.test",
        )
        self.assertNotIn("Access-Control-Allow-Origin", response)


class PermissionEnforcementTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Perm Dental")
        self.receptionist = User.objects.create_user(
            "front@perm.test",
            "pw",
            name="Front Desk",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        self.dentist = User.objects.create_user(
            "dentist@perm.test",
            "pw",
            name="Dr Perm",
            clinic=self.clinic,
            role=Role.objects.get(slug="dentist"),
        )
        self.admin = User.objects.create_user(
            "admin@perm.test",
            "pw",
            name="Clinic Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.patient = Patient.objects.create(
            clinic=self.clinic,
            first_name="John",
        )
        self.service = Service.objects.create(
            clinic=self.clinic,
            name="Checkup",
            duration_minutes=30,
        )

    def test_me_returns_role_permissions(self):
        self.client.force_authenticate(user=self.receptionist)
        response = self.client.get("/v1/users/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["role"]["slug"], "receptionist")
        self.assertIn("patients-manage", response.data["permissions"])
        self.assertNotIn("inventory-view", response.data["permissions"])
        self.assertNotIn("reports-view", response.data["permissions"])

    def test_unauthenticated_request_is_401(self):
        response = self.client.get("/v1/patients/")
        self.assertEqual(response.status_code, 401)

    def test_dentist_can_view_but_not_create_patients(self):
        self.client.force_authenticate(user=self.dentist)
        listing = self.client.get("/v1/patients/")
        self.assertEqual(listing.status_code, 200)

        created = self.client.post(
            "/v1/patients/",
            {"first_name": "New"},
            format="json",
        )
        self.assertEqual(created.status_code, 403)

    def test_receptionist_cannot_access_inventory(self):
        self.client.force_authenticate(user=self.receptionist)
        response = self.client.get("/v1/inventory/items/")
        self.assertEqual(response.status_code, 403)

    def test_clinic_admin_can_manage_inventory(self):
        Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug="pro"),
            starts_on=timezone.localdate(),
        )
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            "/v1/inventory/items/",
            {"name": "Gloves"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)

    def test_service_manage_is_admin_only(self):
        self.client.force_authenticate(user=self.receptionist)
        denied = self.client.post(
            "/v1/services/",
            {"name": "Cleaning"},
            format="json",
        )
        self.assertEqual(denied.status_code, 403)
        self.assertEqual(self.client.get("/v1/services/").status_code, 200)

        self.client.force_authenticate(user=self.admin)
        allowed = self.client.post(
            "/v1/services/",
            {"name": "Cleaning"},
            format="json",
        )
        self.assertEqual(allowed.status_code, 201)

    def test_dentist_can_manage_clinical_records(self):
        self.client.force_authenticate(user=self.dentist)
        response = self.client.post(
            "/v1/records/visits/",
            {
                "patient": self.patient.pk,
                "dentist": self.dentist.pk,
                "visit_date": timezone.localdate().isoformat(),
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)

    def test_revenue_requires_reports_permission(self):
        Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug="pro"),
            starts_on=timezone.localdate(),
        )

        self.client.force_authenticate(user=self.receptionist)
        self.assertEqual(
            self.client.get("/v1/dashboard/summary/").status_code,
            200,
        )
        self.assertEqual(
            self.client.get("/v1/dashboard/revenue/").status_code,
            403,
        )

        self.client.force_authenticate(user=self.admin)
        self.assertEqual(
            self.client.get("/v1/dashboard/revenue/").status_code,
            200,
        )

    def test_superuser_receives_all_permissions(self):
        superuser = User.objects.create_superuser(
            "root@provider.test",
            "pw",
            name="Root",
        )
        self.client.force_authenticate(user=superuser)
        response = self.client.get("/v1/users/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            len(response.data["permissions"]),
            Permission.objects.count(),
        )
        self.assertIn("inventory-manage", response.data["permissions"])


class ApiContractTests(TestCase):
    def test_openapi_schema_is_available(self):
        response = APIClient().get("/v1/schema/")
        self.assertEqual(response.status_code, 200)

    def test_swagger_ui_is_available(self):
        response = APIClient().get("/v1/docs/")
        self.assertEqual(response.status_code, 200)

    def test_schema_documents_error_envelope(self):
        response = APIClient().get("/v1/schema/")
        self.assertIn(b"ErrorEnvelope", response.content)

    @override_settings(API_DOCS_ENABLED=False)
    def test_docs_can_be_disabled(self):
        for path in ("/v1/schema/", "/v1/docs/", "/v1/redoc/"):
            response = APIClient().get(path)
            self.assertEqual(response.status_code, 404)

    @override_settings(DEBUG=False)
    def test_unmatched_route_uses_error_envelope(self):
        response = APIClient().get("/v1/does-not-exist/")
        self.assertEqual(response.status_code, 404)
        self.assertIn("detail", response.json())
        self.assertIsNone(response.json()["errors"])

    def test_healthz_reports_ok(self):
        response = APIClient().get("/healthz/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "ok")
        self.assertEqual(response.data["database"], "up")

    def test_unauthenticated_error_envelope(self):
        response = APIClient().get("/v1/patients/")
        self.assertEqual(response.status_code, 401)
        self.assertIn("detail", response.data)
        self.assertIn("errors", response.data)
        self.assertIsNone(response.data["errors"])

    def test_validation_error_envelope(self):
        response = APIClient().post(
            "/v1/users/auth/login/",
            {},
            format="json",
            REMOTE_ADDR="10.10.10.10",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["detail"], "Validation failed.")
        self.assertIn("email", response.data["errors"])
        self.assertIn("password", response.data["errors"])


class QueryParameterTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Query Dental")
        self.user = User.objects.create_user(
            "front@query.test",
            "pw",
            name="Front Desk",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        self.client.force_authenticate(user=self.user)

    def test_invalid_bool_is_rejected(self):
        response = self.client.get("/v1/notifications/?is_read=maybe")
        self.assertEqual(response.status_code, 400)
        self.assertIn("is_read", response.data["errors"])

    def test_invalid_date_is_rejected(self):
        response = self.client.get("/v1/appointments/?date=not-a-date")
        self.assertEqual(response.status_code, 400)
        self.assertIn("date", response.data["errors"])

    def test_invalid_int_is_rejected(self):
        response = self.client.get("/v1/billing/?patient=abc")
        self.assertEqual(response.status_code, 400)
        self.assertIn("patient", response.data["errors"])

    def test_invalid_choice_is_rejected(self):
        response = self.client.get("/v1/billing/?status=nope")
        self.assertEqual(response.status_code, 400)
        self.assertIn("status", response.data["errors"])

    def test_valid_filters_are_accepted(self):
        response = self.client.get("/v1/appointments/?status=booked")
        self.assertEqual(response.status_code, 200)
        response = self.client.get("/v1/notifications/?is_read=false")
        self.assertEqual(response.status_code, 200)

    def test_schema_documents_query_parameters(self):
        response = APIClient().get("/v1/schema/")
        document = response.content.decode()
        for name in ("low_stock", "is_read", "tooth_number", "date"):
            self.assertIn(name, document)


class SeedDemoCommandTests(TestCase):
    def _seed(self):
        output = StringIO()
        call_command("seed_demo", stdout=output)
        return output.getvalue()

    def test_seed_creates_demo_data(self):
        output = self._seed()
        self.assertIn("Demo data ready", output)
        clinic = Clinic.objects.get(slug="demo-clinic")
        self.assertEqual(clinic.users.count(), 3)
        self.assertEqual(Service.objects.filter(clinic=clinic).count(), 4)
        self.assertEqual(Patient.objects.filter(clinic=clinic).count(), 5)
        self.assertEqual(Appointment.objects.filter(clinic=clinic).count(), 5)
        self.assertEqual(InventoryItem.objects.filter(clinic=clinic).count(), 4)
        self.assertTrue(
            Subscription.objects.filter(
                clinic=clinic,
                status=Subscription.Status.ACTIVE,
            ).exists()
        )
        self.assertTrue(Visit.objects.filter(clinic=clinic).exists())
        self.assertTrue(Treatment.objects.filter(clinic=clinic).exists())
        self.assertTrue(Prescription.objects.filter(clinic=clinic).exists())
        self.assertTrue(Invoice.objects.filter(clinic=clinic).exists())
        self.assertTrue(Payment.objects.filter(clinic=clinic).exists())

    def test_seed_is_idempotent(self):
        self._seed()
        counts = (
            Clinic.objects.count(),
            User.objects.count(),
            Service.objects.count(),
            Patient.objects.count(),
            Appointment.objects.count(),
            QueueEntry.objects.count(),
            InventoryItem.objects.count(),
            Visit.objects.count(),
            Treatment.objects.count(),
            Prescription.objects.count(),
            Invoice.objects.count(),
            Payment.objects.count(),
        )
        self._seed()
        self.assertEqual(
            counts,
            (
                Clinic.objects.count(),
                User.objects.count(),
                Service.objects.count(),
                Patient.objects.count(),
                Appointment.objects.count(),
                QueueEntry.objects.count(),
                InventoryItem.objects.count(),
                Visit.objects.count(),
                Treatment.objects.count(),
                Prescription.objects.count(),
                Invoice.objects.count(),
                Payment.objects.count(),
            ),
        )

    def test_seed_sets_known_credentials_and_roles(self):
        self._seed()
        admin = User.objects.get(email="admin@demo.local")
        self.assertTrue(admin.check_password("DemoPass123!"))
        self.assertEqual(admin.role.slug, "clinic-admin")
        self.assertTrue(
            User.objects.filter(
                email="dentist@demo.local",
                role__slug="dentist",
            ).exists()
        )
        self.assertTrue(
            User.objects.filter(
                email="reception@demo.local",
                role__slug="receptionist",
            ).exists()
        )

        platform = User.objects.get(email="platform@demo.local")
        self.assertTrue(platform.is_platform_admin)
        self.assertIsNone(platform.clinic)
        self.assertIsNone(platform.role)
        self.assertTrue(platform.check_password("DemoPass123!"))
