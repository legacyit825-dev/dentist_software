from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.appointments.models import Appointment, QueueEntry
from apps.clinics.models import Clinic
from apps.notifications.models import Notification
from apps.patients.models import Patient
from apps.services.models import Service
from apps.users.models import Role, User


class AppointmentApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.other_clinic = Clinic.objects.create(name="Beta Dental")
        self.receptionist = User.objects.create_user(
            "front@alpha.test",
            "pw",
            name="Front Desk",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        self.dentist = User.objects.create_user(
            "dentist@alpha.test",
            "pw",
            name="Dr Smith",
            clinic=self.clinic,
            role=Role.objects.get(slug="dentist"),
        )
        self.service = Service.objects.create(
            clinic=self.clinic,
            name="Checkup",
            duration_minutes=30,
        )
        self.patient = Patient.objects.create(
            clinic=self.clinic,
            first_name="John",
            last_name="Doe",
        )
        self.client.force_authenticate(user=self.receptionist)
        self.start = (timezone.now() + timedelta(days=1)).replace(microsecond=0)
        self.end = self.start + timedelta(minutes=30)

    def _payload(self, **overrides):
        data = {
            "patient": self.patient.pk,
            "dentist": self.dentist.pk,
            "service": self.service.pk,
            "starts_at": self.start.isoformat(),
            "ends_at": self.end.isoformat(),
        }
        data.update(overrides)
        return data

    def test_create_appointment_defaults(self):
        response = self.client.post(
            "/v1/appointments/",
            self._payload(),
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "booked")
        self.assertEqual(response.data["booked_by"], self.receptionist.pk)
        self.assertTrue(response.data["slug"])

    def test_create_notifies_admins_and_dentist(self):
        admin = User.objects.create_user(
            "admin@alpha.test",
            "pw",
            name="Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        response = self.client.post(
            "/v1/appointments/",
            self._payload(),
            format="json",
        )
        self.assertEqual(response.status_code, 201)

        notifications = Notification.objects.filter(
            type=Notification.Type.APPOINTMENT
        )
        self.assertEqual(notifications.count(), 2)
        self.assertEqual(
            set(notifications.values_list("user_id", flat=True)),
            {admin.pk, self.dentist.pk},
        )

    def test_transition_notifies(self):
        appointment = Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            starts_at=self.start,
            ends_at=self.end,
        )
        response = self.client.post(
            f"/v1/appointments/{appointment.pk}/transition/",
            {"status": "confirmed"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)

        notification = Notification.objects.get(
            type=Notification.Type.APPOINTMENT
        )
        self.assertEqual(notification.user, self.dentist)
        self.assertIn("confirmed", notification.title.lower())

    def test_ends_at_computed_from_service(self):
        payload = self._payload()
        payload.pop("ends_at")
        response = self.client.post("/v1/appointments/", payload, format="json")
        self.assertEqual(response.status_code, 201)
        appointment = Appointment.objects.get()
        duration = appointment.ends_at - appointment.starts_at
        self.assertEqual(int(duration.total_seconds()), 1800)

    def test_overlapping_appointment_rejected(self):
        Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            starts_at=self.start,
            ends_at=self.end,
        )
        response = self.client.post(
            "/v1/appointments/",
            self._payload(
                starts_at=(self.start + timedelta(minutes=15)).isoformat(),
                ends_at=(self.end + timedelta(minutes=15)).isoformat(),
            ),
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_transition_updates_status(self):
        appointment = Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            starts_at=self.start,
            ends_at=self.end,
        )
        response = self.client.post(
            f"/v1/appointments/{appointment.pk}/transition/",
            {"status": "confirmed"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        appointment.refresh_from_db()
        self.assertEqual(appointment.status, "confirmed")

    def test_reschedule_notifies(self):
        appointment = Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            starts_at=self.start,
            ends_at=self.end,
        )
        new_start = self.start + timedelta(hours=2)
        response = self.client.patch(
            f"/v1/appointments/{appointment.pk}/",
            {
                "starts_at": new_start.isoformat(),
                "ends_at": (new_start + timedelta(minutes=30)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)

        notification = Notification.objects.get(
            type=Notification.Type.APPOINTMENT
        )
        self.assertEqual(notification.user, self.dentist)
        self.assertIn("rescheduled", notification.title.lower())

    def test_invalid_transition_rejected(self):
        appointment = Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            starts_at=self.start,
            ends_at=self.end,
            status=Appointment.Status.COMPLETED,
        )
        response = self.client.post(
            f"/v1/appointments/{appointment.pk}/transition/",
            {"status": "booked"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_list_only_returns_own_clinic(self):
        other_patient = Patient.objects.create(
            clinic=self.other_clinic,
            first_name="Out",
        )
        other_dentist = User.objects.create_user(
            "dentist@beta.test",
            "pw",
            name="Dr Beta",
            clinic=self.other_clinic,
            role=Role.objects.get(slug="dentist"),
        )
        Appointment.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            dentist=self.dentist,
            starts_at=self.start,
            ends_at=self.end,
        )
        Appointment.objects.create(
            clinic=self.other_clinic,
            patient=other_patient,
            dentist=other_dentist,
            starts_at=self.start,
            ends_at=self.end,
        )
        response = self.client.get("/v1/appointments/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)


class QueueApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.user = User.objects.create_user(
            "front@alpha.test",
            "pw",
            name="Front Desk",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )
        self.patient = Patient.objects.create(
            clinic=self.clinic,
            first_name="John",
        )
        self.client.force_authenticate(user=self.user)

    def test_queue_numbers_increment_per_clinic_day(self):
        first = QueueEntry.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            queue_date=timezone.localdate(),
        )
        second = QueueEntry.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            queue_date=timezone.localdate(),
        )
        self.assertEqual(first.queue_number, 1)
        self.assertEqual(second.queue_number, 2)

    def test_queue_numbers_reset_per_day(self):
        yesterday = timezone.localdate() - timedelta(days=1)
        old = QueueEntry.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            queue_date=yesterday,
        )
        today = QueueEntry.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            queue_date=timezone.localdate(),
        )
        self.assertEqual(old.queue_number, 1)
        self.assertEqual(today.queue_number, 1)

    def test_create_queue_entry_defaults_date(self):
        response = self.client.post(
            "/v1/appointments/queue/",
            {"patient": self.patient.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        entry = QueueEntry.objects.get()
        self.assertEqual(entry.queue_date, timezone.localdate())
        self.assertEqual(entry.status, "waiting")

    def test_queue_actions(self):
        entry = QueueEntry.objects.create(
            clinic=self.clinic,
            patient=self.patient,
            queue_date=timezone.localdate(),
        )

        self.client.post(f"/v1/appointments/queue/{entry.pk}/check-in/")
        entry.refresh_from_db()
        self.assertIsNotNone(entry.checked_in_at)

        self.client.post(f"/v1/appointments/queue/{entry.pk}/call/")
        entry.refresh_from_db()
        self.assertEqual(entry.status, "in_progress")
        self.assertIsNotNone(entry.called_at)

        self.client.post(f"/v1/appointments/queue/{entry.pk}/complete/")
        entry.refresh_from_db()
        self.assertEqual(entry.status, "done")
