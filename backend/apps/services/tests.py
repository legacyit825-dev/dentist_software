from django.test import TestCase
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.services.models import Service
from apps.users.models import Role, User


class ServiceApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.other_clinic = Clinic.objects.create(name="Beta Dental")
        self.user = User.objects.create_user(
            "svc@clinic.test",
            "pw",
            name="Svc",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.client.force_authenticate(user=self.user)

    def test_create_service_scopes_to_clinic(self):
        response = self.client.post(
            "/v1/services/",
            {"name": "Teeth Cleaning", "price": "40.00", "duration_minutes": 30},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["slug"], "teeth-cleaning")
        self.assertEqual(Service.objects.get().clinic, self.clinic)

    def test_list_only_returns_own_clinic(self):
        Service.objects.create(clinic=self.clinic, name="Filling")
        Service.objects.create(clinic=self.other_clinic, name="Extraction")
        response = self.client.get("/v1/services/")
        self.assertEqual(response.status_code, 200)
        names = [item["name"] for item in response.data["results"]]
        self.assertEqual(names, ["Filling"])

    def test_duplicate_name_gets_unique_slug(self):
        Service.objects.create(clinic=self.clinic, name="Filling")
        response = self.client.post(
            "/v1/services/",
            {"name": "Filling"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["slug"], "filling-2")

    def test_user_without_clinic_is_denied(self):
        self.client.force_authenticate(
            user=User.objects.create_superuser("root@provider.test", "pw", name="Root")
        )
        response = self.client.get("/v1/services/")
        self.assertEqual(response.status_code, 403)
