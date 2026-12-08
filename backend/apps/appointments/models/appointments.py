"""Appointment model and status lifecycle."""

from django.db import models

from apps.utils.models.base_model import ClinicScopedSoftDeleteModel
from apps.utils.xlib.slugs import unique_slugify


class Appointment(ClinicScopedSoftDeleteModel):
    class Type(models.TextChoices):
        SCHEDULED = "scheduled", "Scheduled"
        WALK_IN = "walk_in", "Walk-in"
        FOLLOW_UP = "follow_up", "Follow-up"

    class Status(models.TextChoices):
        BOOKED = "booked", "Booked"
        CONFIRMED = "confirmed", "Confirmed"
        CHECKED_IN = "checked_in", "Checked in"
        IN_PROGRESS = "in_progress", "In progress"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        NO_SHOW = "no_show", "No show"

    TRANSITIONS = {
        Status.BOOKED: {
            Status.CONFIRMED,
            Status.CHECKED_IN,
            Status.CANCELLED,
            Status.NO_SHOW,
        },
        Status.CONFIRMED: {
            Status.CHECKED_IN,
            Status.CANCELLED,
            Status.NO_SHOW,
        },
        Status.CHECKED_IN: {
            Status.IN_PROGRESS,
            Status.CANCELLED,
        },
        Status.IN_PROGRESS: {
            Status.COMPLETED,
        },
        Status.COMPLETED: set(),
        Status.CANCELLED: set(),
        Status.NO_SHOW: set(),
    }

    slug = models.SlugField(max_length=150)
    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="appointments",
    )
    dentist = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="appointments_as_dentist",
    )
    service = models.ForeignKey(
        "services.Service",
        on_delete=models.PROTECT,
        related_name="appointments",
        null=True,
        blank=True,
    )
    booked_by = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="appointments_booked",
        null=True,
        blank=True,
    )
    type = models.CharField(
        max_length=20,
        choices=Type.choices,
        default=Type.SCHEDULED,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.BOOKED,
    )
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    reason = models.CharField(max_length=255, blank=True)
    cancel_reason = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = "appointments"
        ordering = ["-starts_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_appointments_clinic_slug",
            )
        ]
        indexes = [
            models.Index(
                fields=["dentist", "starts_at"],
                name="idx_appt_dentist_time",
            ),
            models.Index(fields=["patient"], name="idx_appt_patient"),
            models.Index(
                fields=["clinic", "starts_at"],
                name="idx_appt_clinic_date",
            ),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            patient_name = self.patient.first_name if self.patient_id else "appt"
            stamp = self.starts_at.strftime("%Y%m%d-%H%M") if self.starts_at else ""
            unique_slugify(
                self,
                f"{patient_name}-{stamp}",
                scope={"clinic": self.clinic},
            )
        super().save(*args, **kwargs)

    def can_transition_to(self, new_status):
        return new_status in self.TRANSITIONS.get(self.status, set())

    def transition_to(self, new_status, cancel_reason=""):
        if not self.can_transition_to(new_status):
            raise ValueError(
                f"Cannot move appointment from {self.status} to {new_status}."
            )
        self.status = new_status
        if new_status == self.Status.CANCELLED and cancel_reason:
            self.cancel_reason = cancel_reason
        self.save(update_fields=["status", "cancel_reason", "updated_at"])

    def __str__(self):
        return f"{self.patient} @ {self.starts_at:%Y-%m-%d %H:%M}"
