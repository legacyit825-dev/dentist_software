from io import StringIO

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings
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


class SeedTestAccountsCommandTests(TestCase):
    @override_settings(DEBUG=False)
    def test_refuses_to_run_when_debug_false(self):
        with self.assertRaises(CommandError):
            call_command("seed_test_accounts")

    @override_settings(DEBUG=True)
    def test_seeds_demo_clinic_and_three_roles_idempotently(self):
        out = StringIO()
        call_command("seed_test_accounts", stdout=out)
        call_command("seed_test_accounts", stdout=out)

        clinics = Clinic.objects.filter(slug="demo-dental-clinic")
        self.assertEqual(clinics.count(), 1)
        clinic = clinics.first()
        self.assertTrue(clinic.is_active)

        expected_accounts = {
            "admin@testclinic.com": ("clinic-admin", "Admin@12345"),
            "dentist@testclinic.com": ("dentist", "Dentist@12345"),
            "receptionist@testclinic.com": ("receptionist", "Receptionist@12345"),
        }
        for email, (role_slug, password) in expected_accounts.items():
            user = User.objects.get(email=email)
            self.assertEqual(user.clinic_id, clinic.pk)
            self.assertEqual(user.role.slug, role_slug)
            self.assertFalse(user.is_superuser)
            self.assertFalse(user.is_staff)
            self.assertTrue(user.has_usable_password())
            self.assertNotEqual(user.password, password)
            self.assertTrue(user.check_password(password))

            client = APIClient()
            login_res = client.post(
                "/v1/users/auth/login/",
                {"email": email, "password": password},
                format="json",
            )
            self.assertEqual(login_res.status_code, 200)
            self.assertEqual(login_res.data["role"]["slug"], role_slug)
            self.assertEqual(login_res.data["clinic"]["id"], clinic.pk)

            me_res = client.get("/v1/users/auth/me/")
            self.assertEqual(me_res.status_code, 200)
            self.assertEqual(me_res.data["role"]["slug"], role_slug)

            logout_res = client.post("/v1/users/auth/logout/")
            self.assertEqual(logout_res.status_code, 204)

            after_logout_res = client.get("/v1/users/auth/me/")
            self.assertEqual(after_logout_res.status_code, 403)

    @override_settings(DEBUG=True)
    def test_remove_flag_cleans_up_seed_data(self):
        call_command("seed_test_accounts", stdout=StringIO())
        call_command("seed_test_accounts", remove=True, stdout=StringIO())
        self.assertFalse(Clinic.all_objects.filter(slug="demo-dental-clinic").exists())
        self.assertFalse(
            User.all_objects.filter(email="admin@testclinic.com").exists()
        )
