from django.test import TestCase
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.users.models import Role, User


class AuthEndpointsTests(TestCase):
    def setUp(self):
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

    def test_login_returns_user(self):
        response = self.client.post(
            "/v1/users/auth/login/",
            {"email": "staff@clinic.test", "password": "secret123"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "staff@clinic.test")

    def test_login_with_bad_password_fails(self):
        response = self.client.post(
            "/v1/users/auth/login/",
            {"email": "staff@clinic.test", "password": "wrong"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_me_requires_authentication(self):
        response = self.client.get("/v1/users/auth/me/")
        self.assertEqual(response.status_code, 403)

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
