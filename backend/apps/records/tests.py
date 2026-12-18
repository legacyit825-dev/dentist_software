from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.patients.models import Patient
from apps.records.models import Prescription, PrescriptionItem, ToothRecord, Visit
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Role, User


class RecordApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.other_clinic = Clinic.objects.create(name="Beta Dental")
        self.dentist = User.objects.create_user(
            "dentist@alpha.test",
            "pw",
            name="Dr Smith",
            clinic=self.clinic,
            role=Role.objects.get(slug="dentist"),
        )
        self.patient = Patient.objects.create(
            clinic=self.clinic,
            first_name="John",
            last_name="Doe",
        )
        self.client.force_authenticate(user=self.dentist)
        self.visit_date = timezone.localdate()

    def test_create_visit(self):
        response = self.client.post(
            "/v1/records/visits/",
            {
                "patient": self.patient.pk,
                "dentist": self.dentist.pk,
                "visit_date": self.visit_date.isoformat(),
                "chief_complaint": "Toothache",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            response.data["slug"],
            f"john-{self.visit_date.isoformat()}",
        )
        self.assertEqual(Visit.objects.get().clinic, self.clinic)

    def test_add_tooth_record_sets_recorder(self):
        response = self.client.post(
            "/v1/records/tooth-records/",
            {
                "patient": self.patient.pk,
                "tooth_number": "11",
                "condition": "cavity",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        record = ToothRecord.objects.get()
        self.assertEqual(record.recorded_by, self.dentist)
        self.assertEqual(record.clinic, self.clinic)

    def test_create_prescription_with_items(self):
        visit = Visit.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            visit_date=self.visit_date,
        )
        response = self.client.post(
            "/v1/records/prescriptions/",
            {
                "visit": visit.pk,
                "patient": self.patient.pk,
                "dentist": self.dentist.pk,
                "issued_on": self.visit_date.isoformat(),
                "items": [{"medicine_name": "Amoxicillin", "dosage": "500mg"}],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        prescription = Prescription.objects.get()
        self.assertEqual(prescription.items.count(), 1)
        self.assertEqual(
            PrescriptionItem.objects.get().medicine_name,
            "Amoxicillin",
        )

    def test_records_are_clinic_scoped(self):
        other_dentist = User.objects.create_user(
            "dentist@beta.test",
            "pw",
            name="Dr Beta",
            clinic=self.other_clinic,
            role=Role.objects.get(slug="dentist"),
        )
        other_patient = Patient.objects.create(
            clinic=self.other_clinic,
            first_name="Out",
        )
        Visit.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            visit_date=self.visit_date,
        )
        Visit.objects.create(
            clinic=self.other_clinic,
            patient=other_patient,
            dentist=other_dentist,
            visit_date=self.visit_date,
        )
        response = self.client.get("/v1/records/visits/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)


class DentalChartRecordTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Chart Dental")
        self.dentist = User.objects.create_user(
            "dentist@chart.test",
            "pw",
            name="Dr Chart",
            clinic=self.clinic,
            role=Role.objects.get(slug="dentist"),
        )
        self.patient = Patient.objects.create(
            clinic=self.clinic,
            first_name="Mia",
            last_name="Stone",
        )
        self.visit = Visit.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            visit_date=timezone.localdate(),
        )
        self.client.force_authenticate(user=self.dentist)

    def test_manual_chart_form_accepts_display_labels(self):
        response = self.client.post(
            "/v1/records/tooth-records/",
            {
                "patient": self.patient.pk,
                "tooth_number": "19",
                "surface": "Occlusal",
                "condition": "Root Canal",
                "notes": "Endodontic treatment planned.",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        record = ToothRecord.objects.get()
        self.assertEqual(record.surface, "occlusal")
        self.assertEqual(record.condition, "root_canal")
        self.assertEqual(record.tooth_number, "19")

    def test_odontogram_payload_create_filter_update_and_delete(self):
        created = self.client.post(
            "/v1/records/tooth-records/",
            {
                "patient": self.patient.pk,
                "visit": self.visit.pk,
                "tooth_number": "16",
                "surface": "whole",
                "condition": "other",
                "notes": "[Condition:Impacted] [Surfaces:M,D] Watch",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        record_id = created.data["id"]

        filtered = self.client.get(
            "/v1/records/tooth-records/",
            {
                "patient": self.patient.pk,
                "visit": self.visit.pk,
                "tooth_number": "16",
            },
        )
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(filtered.data["count"], 1)
        self.assertEqual(filtered.data["results"][0]["id"], record_id)

        updated = self.client.patch(
            f"/v1/records/tooth-records/{record_id}/",
            {"surface": None, "notes": "Updated finding."},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertIsNone(updated.data["surface"])
        self.assertEqual(updated.data["notes"], "Updated finding.")

        deleted = self.client.delete(
            f"/v1/records/tooth-records/{record_id}/"
        )
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(ToothRecord.objects.filter(pk=record_id).exists())

    def test_tooth_number_must_be_in_universal_chart_range(self):
        for value in ("0", "33", "abc"):
            with self.subTest(value=value):
                response = self.client.post(
                    "/v1/records/tooth-records/",
                    {
                        "patient": self.patient.pk,
                        "tooth_number": value,
                        "condition": "cavity",
                    },
                    format="json",
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn("tooth_number", response.data["errors"])

    def test_newest_tooth_finding_is_returned_first(self):
        first = ToothRecord.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            tooth_number="11",
            condition="healthy",
        )
        second = ToothRecord.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            tooth_number="11",
            condition="cavity",
        )
        response = self.client.get(
            "/v1/records/tooth-records/",
            {"patient": self.patient.pk, "tooth_number": "11"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["id"] for row in response.data["results"]],
            [second.pk, first.pk],
        )


class VisitQuotaTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Quota Dental")
        self.dentist = User.objects.create_user(
            "dentist@quota.test",
            "pw",
            name="Dr Quota",
            clinic=self.clinic,
            role=Role.objects.get(slug="dentist"),
        )
        self.patient = Patient.objects.create(
            clinic=self.clinic,
            first_name="Quota",
            last_name="Patient",
        )
        plan = Plan.objects.create(
            name="One Visit",
            max_visits_per_month=1,
        )
        Subscription.objects.create(
            clinic=self.clinic,
            plan=plan,
            starts_on=timezone.localdate(),
        )
        self.client.force_authenticate(user=self.dentist)

    def _create_visit(self):
        return self.client.post(
            "/v1/records/visits/",
            {
                "patient": self.patient.pk,
                "dentist": self.dentist.pk,
                "visit_date": timezone.localdate().isoformat(),
            },
            format="json",
        )

    def test_monthly_visit_quota_is_enforced(self):
        self.assertEqual(self._create_visit().status_code, 201)
        blocked = self._create_visit()
        self.assertEqual(blocked.status_code, 400)
        self.assertIn("monthly visit limit", str(blocked.data))
        self.assertEqual(Visit.objects.count(), 1)
