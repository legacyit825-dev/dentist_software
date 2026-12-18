from datetime import timedelta
from decimal import Decimal

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.appointments.models import Appointment
from apps.clinics.models import Clinic
from apps.patients.models import Patient
from apps.records.models import Visit
from apps.services.models import Service
from apps.treatments.models import FollowUp, Treatment
from apps.users.models import Role, User


class TreatmentApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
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
        )
        self.service = Service.objects.create(
            clinic=self.clinic,
            name="Root Canal",
            price=Decimal("250.00"),
            duration_minutes=60,
        )
        self.client.force_authenticate(user=self.dentist)

    def test_create_treatment_copies_service_price(self):
        response = self.client.post(
            "/v1/treatments/",
            {
                "patient": self.patient.pk,
                "service": self.service.pk,
                "dentist": self.dentist.pk,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        treatment = Treatment.objects.get()
        self.assertEqual(treatment.cost, Decimal("250.00"))
        self.assertEqual(treatment.status, "planned")

    def test_completed_treatment_sets_completed_on(self):
        response = self.client.post(
            "/v1/treatments/",
            {
                "patient": self.patient.pk,
                "service": self.service.pk,
                "dentist": self.dentist.pk,
                "status": "completed",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Treatment.objects.get().completed_on,
            timezone.localdate(),
        )

    def test_follow_up_create_and_book(self):
        visit = Visit.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            visit_date=timezone.localdate(),
        )
        response = self.client.post(
            "/v1/treatments/follow-ups/",
            {
                "visit": visit.pk,
                "patient": self.patient.pk,
                "suggested_date": timezone.localdate().isoformat(),
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        follow_up = FollowUp.objects.get()
        self.assertEqual(follow_up.suggested_by, self.dentist)
        self.assertEqual(follow_up.status, "suggested")

        bad = self.client.post(
            f"/v1/treatments/follow-ups/{follow_up.pk}/transition/",
            {"status": "booked"},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)

        start = (timezone.now() + timedelta(days=2)).replace(microsecond=0)
        appointment = Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            starts_at=start,
            ends_at=start + timedelta(minutes=30),
        )
        good = self.client.post(
            f"/v1/treatments/follow-ups/{follow_up.pk}/transition/",
            {"status": "booked", "appointment": appointment.pk},
            format="json",
        )
        self.assertEqual(good.status_code, 200)
        follow_up.refresh_from_db()
        self.assertEqual(follow_up.status, "booked")
        self.assertEqual(follow_up.appointment_id, appointment.pk)


class TreatmentChartApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Chart Treatment Dental")
        self.dentist = User.objects.create_user(
            "dentist@chart-tx.test",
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
        self.service = Service.objects.create(
            clinic=self.clinic,
            name="Crown",
            price=Decimal("400.00"),
            duration_minutes=60,
        )
        self.client.force_authenticate(user=self.dentist)

    def test_chart_treatment_create_filter_patch_and_delete(self):
        planned_on = timezone.localdate().isoformat()
        created = self.client.post(
            "/v1/treatments/",
            {
                "patient": self.patient.pk,
                "service": self.service.pk,
                "dentist": self.dentist.pk,
                "visit": None,
                "tooth_number": "16",
                "status": "planned",
                "cost": "425.50",
                "planned_on": planned_on,
                "notes": "[Surfaces:O,M] Crown prep",
                "followup_advice": "Review in two weeks.",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        treatment_id = created.data["id"]
        self.assertEqual(created.data["tooth_number"], "16")
        self.assertEqual(created.data["notes"], "[Surfaces:O,M] Crown prep")

        filtered = self.client.get(
            "/v1/treatments/",
            {
                "patient": self.patient.pk,
                "dentist": self.dentist.pk,
                "status": "planned",
            },
        )
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(filtered.data["count"], 1)
        self.assertEqual(filtered.data["results"][0]["id"], treatment_id)

        wrong_status = self.client.get(
            "/v1/treatments/",
            {"patient": self.patient.pk, "status": "completed"},
        )
        self.assertEqual(wrong_status.data["count"], 0)

        completed = self.client.patch(
            f"/v1/treatments/{treatment_id}/",
            {"status": "Completed"},
            format="json",
        )
        self.assertEqual(completed.status_code, 200)
        self.assertEqual(completed.data["status"], "completed")
        self.assertEqual(completed.data["completed_on"], planned_on)

        updated = self.client.patch(
            f"/v1/treatments/{treatment_id}/",
            {
                "tooth_number": "17",
                "visit": None,
                "cost": "450.00",
                "planned_on": None,
                "notes": "Final crown seated.",
                "followup_advice": "No further review.",
            },
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["tooth_number"], "17")
        self.assertEqual(updated.data["cost"], "450.00")
        self.assertIsNone(updated.data["planned_on"])
        self.assertEqual(updated.data["completed_on"], planned_on)
        self.assertEqual(updated.data["notes"], "Final crown seated.")

        deleted = self.client.delete(f"/v1/treatments/{treatment_id}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(Treatment.objects.filter(pk=treatment_id).exists())
        self.assertTrue(
            Treatment.all_objects.get(pk=treatment_id).is_deleted
        )

    def test_treatment_tooth_number_validation(self):
        for value in ("33", "abc"):
            with self.subTest(value=value):
                response = self.client.post(
                    "/v1/treatments/",
                    {
                        "patient": self.patient.pk,
                        "service": self.service.pk,
                        "dentist": self.dentist.pk,
                        "tooth_number": value,
                    },
                    format="json",
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn("tooth_number", response.data["errors"])

    def test_treatment_blank_tooth_and_display_status_are_accepted(self):
        response = self.client.post(
            "/v1/treatments/",
            {
                "patient": self.patient.pk,
                "service": self.service.pk,
                "dentist": self.dentist.pk,
                "tooth_number": "",
                "status": "In Progress",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "in_progress")
