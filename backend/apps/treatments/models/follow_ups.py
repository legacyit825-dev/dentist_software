"""Follow-up suggestions linked to a visit and (optionally) an appointment."""

from django.db import models

from apps.utils.models.base_model import ClinicScopedModel


class FollowUp(ClinicScopedModel):
    class Status(models.TextChoices):
        SUGGESTED = "suggested", "Suggested"
        BOOKED = "booked", "Booked"
        COMPLETED = "completed", "Completed"
        DISMISSED = "dismissed", "Dismissed"

    TRANSITIONS = {
        Status.SUGGESTED: {
            Status.BOOKED,
            Status.COMPLETED,
            Status.DISMISSED,
        },
        Status.BOOKED: {
            Status.COMPLETED,
            Status.DISMISSED,
        },
        Status.COMPLETED: set(),
        Status.DISMISSED: set(),
    }

    visit = models.ForeignKey(
        "records.Visit",
        on_delete=models.PROTECT,
        related_name="follow_ups",
    )
    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="follow_ups",
    )
    suggested_by = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="follow_ups_suggested",
    )
    appointment = models.ForeignKey(
        "appointments.Appointment",
        on_delete=models.PROTECT,
        related_name="follow_ups",
        null=True,
        blank=True,
    )
    suggested_date = models.DateField(null=True, blank=True)
    reason = models.CharField(max_length=255, blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.SUGGESTED,
    )

    class Meta:
        db_table = "follow_ups"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["clinic", "status"],
                name="idx_followups_status",
            )
        ]

    def can_transition_to(self, new_status):
        return new_status in self.TRANSITIONS.get(self.status, set())

    def __str__(self):
        return f"Follow-up for {self.patient} ({self.status})"
