from django.test import TestCase, TransactionTestCase
from rest_framework.test import APIClient

from apps.clinics.models import Clinic, NumberSequence
from apps.clinics.services.sequences import allocate_number
from apps.users.models import Role, User


class ClinicProfileApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(
            name="Profile Dental",
            phone="555-0100",
        )
        self.admin = User.objects.create_user(
            "admin@profile.test",
            "pw",
            name="Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.dentist = User.objects.create_user(
            "dentist@profile.test",
            "pw",
            name="Dentist",
            clinic=self.clinic,
            role=Role.objects.get(slug="dentist"),
        )

    def test_profile_requires_authentication(self):
        response = APIClient().get("/v1/clinics/current/")
        self.assertEqual(response.status_code, 401)

    def test_get_current_clinic(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.get("/v1/clinics/current/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Profile Dental")
        self.assertEqual(response.data["phone"], "555-0100")

    def test_all_staff_can_view_profile(self):
        self.client.force_authenticate(user=self.dentist)
        response = self.client.get("/v1/clinics/current/")
        self.assertEqual(response.status_code, 200)

    def test_dentist_cannot_update_profile(self):
        self.client.force_authenticate(user=self.dentist)
        response = self.client.patch(
            "/v1/clinics/current/",
            {"name": "Hacked Dental"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_admin_can_update_profile(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.patch(
            "/v1/clinics/current/",
            {
                "name": "Renamed Dental",
                "address": "1 Main St",
                "logo_path": "clinic/logo.png",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.clinic.refresh_from_db()
        self.assertEqual(self.clinic.name, "Renamed Dental")
        self.assertEqual(self.clinic.address, "1 Main St")
        self.assertEqual(self.clinic.slug, "profile-dental")


class NumberSequenceTests(TestCase):
    def setUp(self):
        self.clinic = Clinic.objects.create(name="Sequence Dental")
        self.other_clinic = Clinic.objects.create(name="Other Dental")

    def test_numbers_increment_per_clinic_and_key(self):
        self.assertEqual(allocate_number(self.clinic, "invoice"), 1)
        self.assertEqual(allocate_number(self.clinic, "invoice"), 2)
        self.assertEqual(allocate_number(self.clinic, "receipt"), 1)
        self.assertEqual(allocate_number(self.other_clinic, "invoice"), 1)

    def test_start_seeds_legacy_records(self):
        self.assertEqual(
            allocate_number(self.clinic, "invoice", start=41),
            42,
        )
        self.assertEqual(
            allocate_number(self.clinic, "invoice", start=0),
            43,
        )

    def test_higher_start_moves_sequence_forward(self):
        allocate_number(self.clinic, "invoice")
        self.assertEqual(
            allocate_number(self.clinic, "invoice", start=9),
            10,
        )
        self.assertEqual(NumberSequence.objects.get().last_value, 10)


class NumberSequenceConcurrencyTests(TransactionTestCase):
    def test_concurrent_allocations_are_unique(self):
        from concurrent.futures import ThreadPoolExecutor

        from django.db import connections

        clinic = Clinic.objects.create(name="Concurrent Dental")

        def worker(_):
            try:
                return allocate_number(clinic, "invoice")
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=5) as pool:
            values = list(pool.map(worker, range(5)))

        self.assertEqual(sorted(values), [1, 2, 3, 4, 5])
