"""Daily clinic queue (walk-ins have no appointment)."""

from django.db import models
from django.db.models import Max

from apps.clinics.services.sequences import allocate_number
from apps.utils.models.base_model import ClinicScopedModel


class QueueEntry(ClinicScopedModel):
    class Status(models.TextChoices):
        WAITING = "waiting", "Waiting"
        IN_PROGRESS = "in_progress", "In progress"
        DONE = "done", "Done"
        LEFT = "left", "Left"

    appointment = models.ForeignKey(
        "appointments.Appointment",
        on_delete=models.PROTECT,
        related_name="queue_entries",
        null=True,
        blank=True,
    )
    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="queue_entries",
    )
    queue_date = models.DateField()
    queue_number = models.PositiveIntegerField()
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.WAITING,
    )
    checked_in_at = models.DateTimeField(null=True, blank=True)
    called_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "queue_entries"
        ordering = ["queue_date", "queue_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "queue_date", "queue_number"],
                name="uq_queue_number",
            )
        ]

    def _next_queue_number(self):
        highest = QueueEntry.objects.filter(
            clinic=self.clinic,
            queue_date=self.queue_date,
        ).aggregate(value=Max("queue_number"))["value"]
        key = f"queue:{self.queue_date.isoformat()}"
        return allocate_number(self.clinic, key, start=highest or 0)

    def save(self, *args, **kwargs):
        if not self.queue_number:
            self.queue_number = self._next_queue_number()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"#{self.queue_number} {self.patient} ({self.queue_date})"
