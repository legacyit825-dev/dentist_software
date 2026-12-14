"""Platform administrator API tests."""

from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.patients.models import Patient
from apps.platform_admin.models import AuditLog
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Role, User


class PlatformApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.platform = User.objects.create_user(
            "platform@dentist.test",
            "PlatformPass123!",
            name="Platform Admin",
            is_platform_admin=True,
        )
        self.clinic = Clinic.objects.create(name="Tenant Clinic")
        self.owner = User.objects.create_user(
            "owner@tenant.test",
            "OwnerPass123!",
            name="Owner",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.subscription = Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug="pro"),
            starts_on=timezone.localdate(),
        )
        self.client.force_authenticate(user=self.platform)

    def test_platform_login_and_normal_login_separation(self):
        login = APIClient().post(
            "/v1/platform/auth/login/",
            {
                "email": "platform@dentist.test",
                "password": "PlatformPass123!",
            },
            format="json",
            REMOTE_ADDR="10.40.0.1",
        )
        self.assertEqual(login.status_code, 200)
        self.assertTrue(login.data["user"]["is_platform_admin"])

        normal = APIClient().post(
            "/v1/users/auth/login/",
            {
                "email": "platform@dentist.test",
                "password": "PlatformPass123!",
            },
            format="json",
            REMOTE_ADDR="10.40.0.2",
        )
        self.assertEqual(normal.status_code, 403)

        staff_on_platform = APIClient().post(
            "/v1/platform/auth/login/",
            {
                "email": "owner@tenant.test",
                "password": "OwnerPass123!",
            },
            format="json",
            REMOTE_ADDR="10.40.0.3",
        )
        self.assertEqual(staff_on_platform.status_code, 401)

    def test_me_and_permission_boundary(self):
        me = self.client.get("/v1/platform/auth/me/")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.data["email"], "platform@dentist.test")

        staff_client = APIClient()
        staff_client.force_authenticate(user=self.owner)
        self.assertEqual(
            staff_client.get("/v1/platform/plans/").status_code,
            403,
        )
        self.assertEqual(
            staff_client.get("/v1/platform/clinics/").status_code,
            403,
        )

    def test_plan_update_is_audited(self):
        plan = Plan.objects.get(slug="pro")
        response = self.client.patch(
            f"/v1/platform/plans/{plan.pk}/",
            {"max_visits_per_month": 777},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        plan.refresh_from_db()
        self.assertEqual(plan.max_visits_per_month, 777)
        self.assertTrue(
            AuditLog.objects.filter(
                action="plan.update",
                target_id=str(plan.pk),
            ).exists()
        )

    def test_clinic_deactivate_and_activate_are_audited(self):
        response = self.client.post(
            f"/v1/platform/clinics/{self.clinic.pk}/deactivate/",
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.clinic.refresh_from_db()
        self.assertFalse(self.clinic.is_active)

        response = self.client.post(
            f"/v1/platform/clinics/{self.clinic.pk}/activate/",
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.clinic.refresh_from_db()
        self.assertTrue(self.clinic.is_active)
        self.assertEqual(
            AuditLog.objects.filter(action__startswith="clinic.").count(),
            2,
        )

    def test_subscription_delete_cancels(self):
        response = self.client.delete(
            f"/v1/platform/subscriptions/{self.subscription.pk}/"
        )
        self.assertEqual(response.status_code, 204)
        self.subscription.refresh_from_db()
        self.assertEqual(
            self.subscription.status,
            Subscription.Status.CANCELLED,
        )
        self.assertEqual(
            self.subscription.ends_on,
            timezone.localdate(),
        )
        self.assertTrue(
            AuditLog.objects.filter(action="subscription.cancel").exists()
        )

    def test_global_records_are_not_tenant_scoped(self):
        other_clinic = Clinic.objects.create(name="Other Tenant")
        Patient.objects.create(clinic=self.clinic, first_name="One")
        Patient.objects.create(clinic=other_clinic, first_name="Two")

        response = self.client.get("/v1/platform/patients/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)

        users = self.client.get("/v1/platform/users/")
        self.assertEqual(users.status_code, 200)
        self.assertEqual(users.data["count"], 2)
