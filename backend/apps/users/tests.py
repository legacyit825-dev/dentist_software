import re
from urllib.parse import parse_qs, urlparse

from django.core import mail
from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Role, User


class AuthEndpointsTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Test Clinic")
        self.role = Role.objects.get(slug="receptionist")
        self.user = User.objects.create_user(
            "staff@clinic.test",
            "secret123",
            name="Staff Person",
            clinic=self.clinic,
            role=self.role,
        )

    def _login(self):
        return self.client.post(
            "/v1/users/auth/login/",
            {"email": "staff@clinic.test", "password": "secret123"},
            format="json",
        )

    def test_login_returns_tokens_and_user(self):
        response = self._login()
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "staff@clinic.test")
        self.assertEqual(response.data["user"]["role"]["slug"], "receptionist")

    def test_access_token_authenticates_requests(self):
        access = self._login().data["access"]
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        response = client.get("/v1/users/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "staff@clinic.test")

    def test_refresh_token_returns_new_access(self):
        refresh = self._login().data["refresh"]
        response = APIClient().post(
            "/v1/users/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_logout_blacklists_refresh_token(self):
        refresh = self._login().data["refresh"]
        response = self.client.post(
            "/v1/users/auth/logout/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(response.status_code, 204)

        retry = APIClient().post(
            "/v1/users/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(retry.status_code, 401)

    def test_login_with_bad_password_fails(self):
        response = self.client.post(
            "/v1/users/auth/login/",
            {"email": "staff@clinic.test", "password": "wrong"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_me_requires_authentication(self):
        response = self.client.get("/v1/users/auth/me/")
        self.assertEqual(response.status_code, 401)

    def test_me_returns_current_user(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get("/v1/users/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "staff@clinic.test")

    def test_patch_me_updates_profile(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.patch(
            "/v1/users/auth/me/",
            {"phone": "555-0100"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.phone, "555-0100")

    def test_logout(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post("/v1/users/auth/logout/")
        self.assertEqual(response.status_code, 204)


class SeedDataTests(TestCase):
    def test_roles_are_seeded(self):
        self.assertEqual(
            set(Role.objects.values_list("slug", flat=True)),
            {"receptionist", "dentist", "clinic-admin"},
        )


class PasswordApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Password Clinic")
        self.user = User.objects.create_user(
            "staff@password.test",
            "OldPass123!",
            name="Staff",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        self.client.force_authenticate(user=self.user)

    def test_change_password_requires_current(self):
        response = self.client.post(
            "/v1/users/auth/change-password/",
            {
                "current_password": "wrong",
                "new_password": "BrandNewPass123!",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_change_password_succeeds(self):
        response = self.client.post(
            "/v1/users/auth/change-password/",
            {
                "current_password": "OldPass123!",
                "new_password": "BrandNewPass123!",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 204)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("BrandNewPass123!"))

    def test_change_password_revokes_refresh_tokens(self):
        login = APIClient().post(
            "/v1/users/auth/login/",
            {"email": self.user.email, "password": "OldPass123!"},
            format="json",
            REMOTE_ADDR="10.11.11.11",
        )
        refresh = login.data["refresh"]

        response = self.client.post(
            "/v1/users/auth/change-password/",
            {
                "current_password": "OldPass123!",
                "new_password": "BrandNewPass123!",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 204)

        retry = APIClient().post(
            "/v1/users/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(retry.status_code, 401)


class PasswordResetTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Reset Clinic")
        self.user = User.objects.create_user(
            "staff@reset.test",
            "OldPass123!",
            name="Reset Person",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )

    def _request_reset(self, email="staff@reset.test"):
        with self.settings(
            EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend"
        ):
            response = self.client.post(
                "/v1/users/auth/password-reset/",
                {"email": email},
                format="json",
                REMOTE_ADDR="10.13.13.13",
            )
        return response

    def _reset_parts(self):
        body = mail.outbox[0].body
        url = re.search(r"https?://\S+", body).group(0)
        query = parse_qs(urlparse(url).query)
        return query["uid"][0], query["token"][0]

    def test_request_sends_email_for_known_user(self):
        response = self._request_reset()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["staff@reset.test"])
        self.assertIn("password", mail.outbox[0].subject.lower())

    def test_request_is_generic_for_unknown_email(self):
        response = self._request_reset("nobody@reset.test")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)

    def test_confirm_sets_new_password(self):
        self._request_reset()
        uid, token = self._reset_parts()
        response = self.client.post(
            "/v1/users/auth/password-reset/confirm/",
            {
                "uid": uid,
                "token": token,
                "new_password": "BrandNewPass123!",
            },
            format="json",
            REMOTE_ADDR="10.13.13.14",
        )
        self.assertEqual(response.status_code, 204)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("BrandNewPass123!"))

    def test_confirm_revokes_refresh_tokens(self):
        login = APIClient().post(
            "/v1/users/auth/login/",
            {"email": self.user.email, "password": "OldPass123!"},
            format="json",
            REMOTE_ADDR="10.13.13.15",
        )
        refresh = login.data["refresh"]

        self._request_reset()
        uid, token = self._reset_parts()
        response = self.client.post(
            "/v1/users/auth/password-reset/confirm/",
            {
                "uid": uid,
                "token": token,
                "new_password": "BrandNewPass123!",
            },
            format="json",
            REMOTE_ADDR="10.13.13.14",
        )
        self.assertEqual(response.status_code, 204)

        retry = APIClient().post(
            "/v1/users/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(retry.status_code, 401)

    def test_confirm_rejects_invalid_token(self):
        self._request_reset()
        uid, _ = self._reset_parts()
        response = self.client.post(
            "/v1/users/auth/password-reset/confirm/",
            {
                "uid": uid,
                "token": "invalid-token",
                "new_password": "BrandNewPass123!",
            },
            format="json",
            REMOTE_ADDR="10.13.13.14",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("non_field_errors", response.data["errors"])

    def test_confirm_rejects_weak_password(self):
        self._request_reset()
        uid, token = self._reset_parts()
        response = self.client.post(
            "/v1/users/auth/password-reset/confirm/",
            {"uid": uid, "token": token, "new_password": "123"},
            format="json",
            REMOTE_ADDR="10.13.13.14",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("new_password", response.data["errors"])

    def test_reset_requests_are_throttled(self):
        for _ in range(5):
            response = self._request_reset("nobody@reset.test")
            self.assertEqual(response.status_code, 200)
        throttled = self._request_reset("nobody@reset.test")
        self.assertEqual(throttled.status_code, 429)
        self.assertIn("errors", throttled.data)


class LoginThrottleTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def test_login_is_rate_limited(self):
        payload = {"email": "nobody@clinic.test", "password": "wrong"}
        for _ in range(10):
            response = self.client.post(
                "/v1/users/auth/login/",
                payload,
                format="json",
                REMOTE_ADDR="10.12.12.12",
            )
            self.assertEqual(response.status_code, 401)

        throttled = self.client.post(
            "/v1/users/auth/login/",
            payload,
            format="json",
            REMOTE_ADDR="10.12.12.12",
        )
        self.assertEqual(throttled.status_code, 429)
        self.assertIn("detail", throttled.data)
        self.assertIn("errors", throttled.data)


class StaffApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Staff Clinic")
        self.admin = User.objects.create_user(
            "admin@staff.test",
            "pw",
            name="Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.dentist = User.objects.create_user(
            "dentist@staff.test",
            "pw",
            name="Dentist",
            clinic=self.clinic,
            role=Role.objects.get(slug="dentist"),
        )
        Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug="pro"),
            starts_on=timezone.localdate(),
        )
        self.client.force_authenticate(user=self.admin)

    def _create_staff(self, **overrides):
        payload = {
            "email": "new@staff.test",
            "name": "New Staff",
            "role": Role.objects.get(slug="receptionist").pk,
            "password": "StrongPass123!",
        }
        payload.update(overrides)
        return self.client.post(
            "/v1/users/staff/",
            payload,
            format="json",
        )

    def test_list_staff(self):
        response = self.client.get("/v1/users/staff/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)

    def test_create_staff(self):
        response = self._create_staff()
        self.assertEqual(response.status_code, 201)
        created = User.objects.get(email="new@staff.test")
        self.assertEqual(created.clinic, self.clinic)
        self.assertTrue(created.check_password("StrongPass123!"))

    def test_dentist_cannot_manage_staff(self):
        self.client.force_authenticate(user=self.dentist)
        self.assertEqual(
            self.client.get("/v1/users/staff/").status_code,
            403,
        )
        self.assertEqual(self._create_staff().status_code, 403)

    def test_assign_role_and_guard_own_role(self):
        created = self._create_staff().data
        response = self.client.patch(
            f"/v1/users/staff/{created['id']}/",
            {"role": Role.objects.get(slug="dentist").pk},
            format="json",
        )
        self.assertEqual(response.status_code, 200)

        own = self.client.patch(
            f"/v1/users/staff/{self.admin.pk}/",
            {"role": Role.objects.get(slug="receptionist").pk},
            format="json",
        )
        self.assertEqual(own.status_code, 400)

    def test_deactivate_staff_and_block_self(self):
        created = self._create_staff().data
        response = self.client.post(
            f"/v1/users/staff/{created['id']}/deactivate/",
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(User.objects.get(pk=created["id"]).is_active)

        own = self.client.post(
            f"/v1/users/staff/{self.admin.pk}/deactivate/",
            format="json",
        )
        self.assertEqual(own.status_code, 400)

    def test_set_password_action(self):
        created = self._create_staff().data
        response = self.client.post(
            f"/v1/users/staff/{created['id']}/set-password/",
            {"password": "AnotherPass123!"},
            format="json",
        )
        self.assertEqual(response.status_code, 204)
        staff = User.objects.get(pk=created["id"])
        self.assertTrue(staff.check_password("AnotherPass123!"))

    def test_staff_limit_requires_plan(self):
        other_clinic = Clinic.objects.create(name="No Plan Clinic")
        other_admin = User.objects.create_user(
            "admin@noplan.test",
            "pw",
            name="No Plan",
            clinic=other_clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.client.force_authenticate(user=other_admin)

        response = self._create_staff(email="blocked@noplan.test")
        self.assertEqual(response.status_code, 400)

    def test_delete_soft_deletes_staff(self):
        created = self._create_staff().data
        response = self.client.delete(
            f"/v1/users/staff/{created['id']}/"
        )
        self.assertEqual(response.status_code, 204)
        self.assertFalse(User.objects.filter(pk=created["id"]).exists())
        self.assertIsNotNone(
            User.all_objects.get(pk=created["id"]).deleted_at
        )

    def test_roles_endpoint_requires_staff_view(self):
        response = self.client.get("/v1/users/roles/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 3)

        self.client.force_authenticate(user=self.dentist)
        denied = self.client.get("/v1/users/roles/")
        self.assertEqual(denied.status_code, 403)

