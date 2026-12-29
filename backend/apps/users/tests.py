import re
import shutil
import tempfile
from datetime import timedelta
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse

from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Invitation, Role, User

JPEG_BYTES = b"\xff\xd8\xff\xe0" + b"\x00" * 64
PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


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


class ProfilePictureApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.media_dir = tempfile.mkdtemp()
        self.override = override_settings(MEDIA_ROOT=self.media_dir)
        self.override.enable()
        self.addCleanup(self.override.disable)
        self.addCleanup(shutil.rmtree, self.media_dir, ignore_errors=True)

        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Avatar Clinic")
        self.user = User.objects.create_user(
            "avatar@clinic.test",
            "secret123",
            name="Avatar User",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.staff = User.objects.create_user(
            "staff-avatar@clinic.test",
            "secret123",
            name="Staff Avatar",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        self.client.force_authenticate(user=self.user)

    def _image(self, name="avatar.jpg", content=JPEG_BYTES, content_type="image/jpeg"):
        return SimpleUploadedFile(name, content, content_type=content_type)

    def _upload_me(self, upload=None):
        return self.client.patch(
            "/v1/users/auth/me/",
            {"profile_picture": upload or self._image()},
            format="multipart",
        )

    def test_me_upload_updates_profile_picture(self):
        response = self._upload_me()
        self.assertEqual(response.status_code, 200)
        url = response.data["profile_picture"]
        self.assertTrue(url.startswith("/media/users/profile-pictures/"))
        self.assertTrue(url.endswith(".jpg"))

        self.user.refresh_from_db()
        self.assertTrue(
            self.user.profile_picture.name.startswith(
                "users/profile-pictures/"
            )
        )
        self.assertTrue(
            self.user.profile_picture.storage.exists(
                self.user.profile_picture.name
            )
        )

        me = self.client.get("/v1/users/auth/me/")
        self.assertEqual(me.data["profile_picture"], url)

        login = APIClient().post(
            "/v1/users/auth/login/",
            {"email": self.user.email, "password": "secret123"},
            format="json",
        )
        self.assertEqual(login.data["user"]["profile_picture"], url)

    def test_replacing_and_clearing_profile_picture_deletes_old_file(self):
        first = self._upload_me(self._image("first.jpg"))
        self.assertEqual(first.status_code, 200)
        self.user.refresh_from_db()
        old_name = self.user.profile_picture.name
        storage = self.user.profile_picture.storage

        second = self._upload_me(
            self._image("second.png", PNG_BYTES, "image/png")
        )
        self.assertEqual(second.status_code, 200)
        self.user.refresh_from_db()
        new_name = self.user.profile_picture.name
        self.assertNotEqual(new_name, old_name)
        self.assertFalse(storage.exists(old_name))
        self.assertTrue(storage.exists(new_name))

        cleared = self.client.patch(
            "/v1/users/auth/me/",
            {"profile_picture": None},
            format="json",
        )
        self.assertEqual(cleared.status_code, 200)
        self.assertFalse(cleared.data["profile_picture"])
        self.user.refresh_from_db()
        self.assertFalse(self.user.profile_picture)
        self.assertFalse(storage.exists(new_name))

    def test_invalid_profile_pictures_are_rejected(self):
        cases = [
            ("not an image", self._image("bad.jpg", b"not-an-image"), False),
            ("wrong extension", self._image("avatar.txt"), False),
            ("empty file", self._image("empty.jpg", b""), False),
            (
                "mismatched content",
                self._image("avatar.png", JPEG_BYTES, "image/png"),
                False,
            ),
            (
                "too large",
                self._image(
                    "large.jpg",
                    JPEG_BYTES + b"\x00" * (1024 * 1024),
                ),
                True,
            ),
        ]
        for label, upload, oversized in cases:
            with self.subTest(label=label):
                if oversized:
                    with override_settings(PROFILE_PICTURE_MAX_UPLOAD_MB=1):
                        response = self._upload_me(upload)
                else:
                    response = self._upload_me(upload)
                self.assertEqual(response.status_code, 400)
                self.assertIn(
                    "profile_picture",
                    response.data["errors"],
                )

    def test_staff_update_can_upload_profile_picture(self):
        response = self.client.patch(
            f"/v1/users/staff/{self.staff.pk}/",
            {"profile_picture": self._image()},
            format="multipart",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn(
            "/media/users/profile-pictures/",
            response.data["profile_picture"],
        )
        self.staff.refresh_from_db()
        self.assertTrue(
            self.staff.profile_picture.storage.exists(
                self.staff.profile_picture.name
            )
        )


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


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend"
)
class SignupTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.payload = {
            "email": "owner@newclinic.test",
            "password": "StrongPass123!",
            "name": "New Owner",
            "clinic_name": "New Clinic Dental",
            "clinic_phone": "555-0100",
            "clinic_address": "1 Main St",
        }

    def test_signup_creates_clinic_admin_and_trial(self):
        response = self.client.post(
            "/v1/users/auth/signup/",
            self.payload,
            format="json",
            REMOTE_ADDR="10.20.0.1",
        )
        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

        user = User.objects.get(email="owner@newclinic.test")
        self.assertEqual(user.clinic.name, "New Clinic Dental")
        self.assertEqual(user.role.slug, "clinic-admin")
        self.assertTrue(user.check_password("StrongPass123!"))

        subscription = Subscription.objects.get(clinic=user.clinic)
        self.assertEqual(subscription.status, Subscription.Status.TRIALING)
        self.assertEqual(subscription.plan.slug, "basic")
        self.assertEqual(subscription.price_paid, 0)
        self.assertEqual(
            subscription.ends_on,
            timezone.localdate() + timedelta(days=7),
        )
        self.assertEqual(len(mail.outbox), 1)

    def test_signup_rejects_duplicate_email(self):
        User.objects.create_user(
            "owner@newclinic.test",
            "pw",
            name="Existing",
        )
        response = self.client.post(
            "/v1/users/auth/signup/",
            self.payload,
            format="json",
            REMOTE_ADDR="10.20.0.2",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data["errors"])


@override_settings(GOOGLE_OAUTH_CLIENT_IDS=["test-client"])
class GoogleOAuthTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Google Clinic")
        self.user = User.objects.create_user(
            "google@clinic.test",
            "pw",
            name="Google Staff",
            clinic=self.clinic,
            role=Role.objects.get(slug="dentist"),
        )
        self.identity = {
            "sub": "google-sub-123",
            "email": "google@clinic.test",
            "email_verified": True,
            "aud": "test-client",
            "iss": "https://accounts.google.com",
            "name": "Google Staff",
        }

    def _post(self, token="fake-token", url="/v1/users/auth/google/"):
        return self.client.post(
            url,
            {"id_token": token},
            format="json",
            REMOTE_ADDR="10.50.0.1",
        )

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_google_login_links_existing_clinic_user(self, verify):
        verify.return_value = self.identity
        response = self._post()
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.google_sub, "google-sub-123")
        verify.assert_called_once()

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_google_login_returns_existing_linked_user(self, verify):
        self.user.google_sub = "google-sub-123"
        self.user.save(update_fields=["google_sub"])
        self.identity["email"] = "other@clinic.test"
        verify.return_value = self.identity
        response = self._post()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["email"], "google@clinic.test")

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_google_login_without_account_is_rejected(self, verify):
        self.identity["email"] = "missing@clinic.test"
        verify.return_value = self.identity
        response = self._post()
        self.assertEqual(response.status_code, 403)
        self.assertFalse(
            User.objects.filter(email="missing@clinic.test").exists()
        )

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_google_login_rejects_unverified_email(self, verify):
        self.identity["email_verified"] = False
        verify.return_value = self.identity
        response = self._post()
        self.assertEqual(response.status_code, 401)

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_google_login_rejects_conflicting_link(self, verify):
        self.user.google_sub = "different-sub"
        self.user.save(update_fields=["google_sub"])
        verify.return_value = self.identity
        response = self._post()
        self.assertEqual(response.status_code, 401)

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_platform_admin_must_use_platform_google_endpoint(self, verify):
        self.user.is_platform_admin = True
        self.user.clinic = None
        self.user.role = None
        self.user.save()
        verify.return_value = self.identity
        response = self._post()
        self.assertEqual(response.status_code, 403)

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_platform_google_login(self, verify):
        self.user.is_platform_admin = True
        self.user.clinic = None
        self.user.role = None
        self.user.save()
        verify.return_value = self.identity
        response = self._post(url="/v1/platform/auth/google/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["user"]["is_platform_admin"])
        self.user.refresh_from_db()
        self.assertEqual(self.user.google_sub, "google-sub-123")

    @override_settings(GOOGLE_OAUTH_CLIENT_IDS=[])
    def test_google_login_requires_configuration(self):
        response = self._post()
        self.assertEqual(response.status_code, 400)
        self.assertIn("not configured", response.data["detail"])

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_google_signup_creates_clinic_and_trial(self, verify):
        identity = {
            "sub": "new-owner-sub",
            "email": "newowner@gmail.test",
            "email_verified": True,
            "aud": "test-client",
            "iss": "https://accounts.google.com",
            "name": "New Owner",
        }
        verify.return_value = identity
        response = self.client.post(
            "/v1/users/auth/google/signup/",
            {
                "id_token": "fake-token",
                "clinic_name": "Google Signup Clinic",
                "clinic_phone": "555-0123",
            },
            format="json",
            REMOTE_ADDR="10.50.0.2",
        )
        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.data)

        user = User.objects.get(email="newowner@gmail.test")
        self.assertEqual(user.name, "New Owner")
        self.assertEqual(user.clinic.name, "Google Signup Clinic")
        self.assertEqual(user.role.slug, "clinic-admin")
        self.assertEqual(user.google_sub, "new-owner-sub")
        self.assertFalse(user.has_usable_password())

        subscription = Subscription.objects.get(clinic=user.clinic)
        self.assertEqual(subscription.status, Subscription.Status.TRIALING)
        self.assertEqual(subscription.plan.slug, "basic")
        self.assertEqual(
            subscription.ends_on,
            timezone.localdate() + timedelta(days=7),
        )

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_google_signup_rejects_existing_email(self, verify):
        verify.return_value = self.identity
        response = self.client.post(
            "/v1/users/auth/google/signup/",
            {
                "id_token": "fake-token",
                "clinic_name": "Duplicate Clinic",
            },
            format="json",
            REMOTE_ADDR="10.50.0.3",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Clinic.objects.filter(name="Duplicate Clinic").count(), 0)


@override_settings(GOOGLE_OAUTH_CLIENT_IDS=["test-client"])
class InvitationGoogleTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Google Invite Clinic")
        self.admin = User.objects.create_user(
            "admin@googleinvite.test",
            "pw",
            name="Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug="pro"),
            starts_on=timezone.localdate(),
        )
        self.invitation = Invitation.objects.create(
            clinic=self.clinic,
            email="newgoogle@invite.test",
            name="New Google",
            role=Role.objects.get(slug="receptionist"),
            invited_by=self.admin,
            expires_at=timezone.now() + timedelta(days=7),
            permission_overrides={"patients-manage": "deny"},
        )
        self.identity = {
            "sub": "invite-google-sub",
            "email": "newgoogle@invite.test",
            "email_verified": True,
            "aud": "test-client",
            "iss": "accounts.google.com",
            "name": "New Google User",
        }

    def _accept(self, token="fake-token"):
        return APIClient().post(
            "/v1/users/invitations/accept/",
            {"token": self.invitation.token, "id_token": token},
            format="json",
            REMOTE_ADDR="10.60.0.1",
        )

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_invitation_accepts_google_identity(self, verify):
        verify.return_value = self.identity
        response = self._accept()
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

        user = User.objects.get(email="newgoogle@invite.test")
        self.assertEqual(user.google_sub, "invite-google-sub")
        self.assertFalse(user.has_usable_password())
        self.assertEqual(user.role.slug, "receptionist")
        self.assertFalse(user.has_clinic_permission("patients-manage"))
        self.invitation.refresh_from_db()
        self.assertEqual(self.invitation.status, Invitation.Status.ACCEPTED)

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_invitation_rejects_mismatched_google_email(self, verify):
        self.identity["email"] = "different@invite.test"
        verify.return_value = self.identity
        response = self._accept()
        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            User.objects.filter(email="newgoogle@invite.test").exists()
        )

    @patch(
        "apps.users.services.google_oauth.id_token.verify_oauth2_token"
    )
    def test_invitation_rejects_password_and_google_together(self, verify):
        verify.return_value = self.identity
        response = APIClient().post(
            "/v1/users/invitations/accept/",
            {
                "token": self.invitation.token,
                "password": "StrongPass123!",
                "id_token": "fake-token",
            },
            format="json",
            REMOTE_ADDR="10.60.0.2",
        )
        self.assertEqual(response.status_code, 400)


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    GOOGLE_OAUTH_CLIENT_IDS=["test-client"],
)
class InvitationTests(TestCase):
    def setUp(self):
        cache.clear()
        mail.outbox.clear()
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Invite Clinic")
        self.admin = User.objects.create_user(
            "admin@invite.test",
            "pw",
            name="Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug="pro"),
            starts_on=timezone.localdate(),
        )
        self.client.force_authenticate(user=self.admin)
        self.role = Role.objects.get(slug="dentist")

    def _invite(self, **overrides):
        payload = {
            "email": "invitee@invite.test",
            "name": "Invitee",
            "role": self.role.pk,
        }
        payload.update(overrides)
        return self.client.post(
            "/v1/users/invitations/",
            payload,
            format="json",
        )

    def test_create_list_resend_revoke_invitation(self):
        response = self._invite()
        self.assertEqual(response.status_code, 201)
        invitation = Invitation.objects.get(email="invitee@invite.test")
        self.assertEqual(invitation.clinic, self.clinic)
        self.assertEqual(invitation.invited_by, self.admin)
        self.assertEqual(len(mail.outbox), 1)

        listing = self.client.get("/v1/users/invitations/")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.data["count"], 1)

        resent = self.client.post(
            f"/v1/users/invitations/{invitation.pk}/resend/",
            format="json",
        )
        self.assertEqual(resent.status_code, 200)
        self.assertEqual(len(mail.outbox), 2)

        revoked = self.client.post(
            f"/v1/users/invitations/{invitation.pk}/revoke/",
            format="json",
        )
        self.assertEqual(revoked.status_code, 200)
        invitation.refresh_from_db()
        self.assertEqual(invitation.status, Invitation.Status.REVOKED)

    def test_preview_and_accept_invitation(self):
        invitation = Invitation.objects.create(
            clinic=self.clinic,
            email="invitee@invite.test",
            name="Invitee",
            role=self.role,
            invited_by=self.admin,
            expires_at=timezone.now() + timedelta(days=7),
            permission_overrides={"patients-manage": "deny"},
        )
        preview = APIClient().get(
            "/v1/users/invitations/preview/",
            {"token": invitation.token},
        )
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(preview.data["clinic"]["name"], "Invite Clinic")

        accepted = APIClient().post(
            "/v1/users/invitations/accept/",
            {
                "token": invitation.token,
                "name": "Accepted User",
                "password": "StrongPass123!",
            },
            format="json",
            REMOTE_ADDR="10.30.0.1",
        )
        self.assertEqual(accepted.status_code, 200)
        self.assertIn("access", accepted.data)

        user = User.objects.get(email="invitee@invite.test")
        self.assertEqual(user.name, "Accepted User")
        self.assertEqual(user.clinic, self.clinic)
        self.assertEqual(user.role.slug, "dentist")
        self.assertFalse(user.has_clinic_permission("patients-manage"))
        self.assertTrue(user.has_clinic_permission("patients-view"))

        invitation.refresh_from_db()
        self.assertEqual(invitation.status, Invitation.Status.ACCEPTED)
        self.assertEqual(invitation.accepted_by, user)

        login = APIClient().post(
            "/v1/users/auth/login/",
            {"email": "invitee@invite.test", "password": "StrongPass123!"},
            format="json",
            REMOTE_ADDR="10.30.0.2",
        )
        self.assertEqual(login.status_code, 200)

    def test_accept_rejects_expired_invitation(self):
        invitation = Invitation.objects.create(
            clinic=self.clinic,
            email="late@invite.test",
            role=self.role,
            invited_by=self.admin,
            expires_at=timezone.now() - timedelta(hours=1),
        )
        response = APIClient().post(
            "/v1/users/invitations/accept/",
            {
                "token": invitation.token,
                "password": "StrongPass123!",
            },
            format="json",
            REMOTE_ADDR="10.30.0.3",
        )
        self.assertEqual(response.status_code, 400)
        invitation.refresh_from_db()
        self.assertEqual(invitation.status, Invitation.Status.EXPIRED)

    def test_pending_invitations_count_toward_staff_limit(self):
        basic = Plan.objects.get(slug="basic")
        Subscription.objects.filter(clinic=self.clinic).update(plan=basic)
        first = self._invite(email="one@invite.test")
        self.assertEqual(first.status_code, 201)
        second = self._invite(email="two@invite.test")
        self.assertEqual(second.status_code, 201)
        blocked = self._invite(email="three@invite.test")
        self.assertEqual(blocked.status_code, 400)

    def test_staff_permission_overrides_are_applied(self):
        created = self.client.post(
            "/v1/users/staff/",
            {
                "email": "override@invite.test",
                "name": "Override User",
                "role": self.role.pk,
                "password": "StrongPass123!",
                "permission_overrides": {
                    "patients-manage": "deny",
                    "billing-view": "allow",
                },
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        user = User.objects.get(email="override@invite.test")
        self.assertFalse(user.has_clinic_permission("patients-manage"))
        self.assertTrue(user.has_clinic_permission("billing-view"))
        self.assertEqual(
            created.data["permission_overrides"],
            {"patients-manage": "deny", "billing-view": "allow"},
        )

