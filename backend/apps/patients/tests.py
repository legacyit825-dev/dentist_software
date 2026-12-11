from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.patients.models import Patient, PatientMedicalHistory
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Role, User


class PatientApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.other_clinic = Clinic.objects.create(name="Beta Dental")
        self.user = User.objects.create_user(
            "staff@alpha.test",
            "pw",
            name="Staff",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug="basic"),
            starts_on=timezone.localdate(),
        )
        self.client.force_authenticate(user=self.user)

    def test_create_patient_generates_code_and_slug(self):
        response = self.client.post(
            "/v1/patients/",
            {"first_name": "John", "last_name": "Doe", "phone": "555-0001"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["patient_code"], "P-0001")
        self.assertEqual(response.data["slug"], "john-doe")

    def test_patient_codes_increment_per_clinic(self):
        first = Patient.objects.create(clinic=self.clinic, first_name="A")
        second = Patient.objects.create(clinic=self.clinic, first_name="B")
        other = Patient.objects.create(clinic=self.other_clinic, first_name="C")
        self.assertEqual(first.patient_code, "P-0001")
        self.assertEqual(second.patient_code, "P-0002")
        self.assertEqual(other.patient_code, "P-0001")

    def test_soft_deleted_patient_code_is_not_reused(self):
        first = Patient.objects.create(clinic=self.clinic, first_name="Gone")
        first.delete()
        second = Patient.objects.create(clinic=self.clinic, first_name="New")
        self.assertFalse(Patient.objects.filter(pk=first.pk).exists())
        self.assertEqual(second.patient_code, "P-0002")

    def test_list_only_returns_own_clinic(self):
        Patient.objects.create(clinic=self.clinic, first_name="In")
        Patient.objects.create(clinic=self.other_clinic, first_name="Out")
        response = self.client.get("/v1/patients/")
        self.assertEqual(response.status_code, 200)
        names = [item["first_name"] for item in response.data["results"]]
        self.assertEqual(names, ["In"])

    def test_add_medical_history(self):
        patient = Patient.objects.create(clinic=self.clinic, first_name="John")
        response = self.client.post(
            f"/v1/patients/{patient.pk}/medical-history/",
            {"type": "allergy", "title": "Penicillin"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        entry = PatientMedicalHistory.objects.get()
        self.assertEqual(entry.patient, patient)
        self.assertEqual(entry.clinic, self.clinic)
        self.assertEqual(entry.recorded_by, self.user)

    def test_patient_limit_is_enforced(self):
        Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.create(
                slug="tiny",
                name="Tiny",
                max_staff=1,
                max_patients=1,
            ),
            starts_on=timezone.localdate(),
        )

        first = self.client.post(
            "/v1/patients/",
            {"first_name": "First"},
            format="json",
        )
        self.assertEqual(first.status_code, 201)

        second = self.client.post(
            "/v1/patients/",
            {"first_name": "Second"},
            format="json",
        )
        self.assertEqual(second.status_code, 400)
        self.assertEqual(
            second.data["detail"],
            "Your plan's patient limit has been reached.",
        )

    def test_list_medical_history(self):
        patient = Patient.objects.create(clinic=self.clinic, first_name="John")
        PatientMedicalHistory.objects.create(
            clinic=self.clinic,
            patient=patient,
            type="condition",
            title="Asthma",
        )
        response = self.client.get(f"/v1/patients/{patient.pk}/medical-history/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
