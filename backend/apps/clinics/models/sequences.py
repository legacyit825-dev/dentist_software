"""Per-clinic counters for human-readable document numbers."""

from django.db import models

from apps.utils.models.base_model import TimeStampedModel


class NumberSequence(TimeStampedModel):
    clinic = models.ForeignKey(
        "clinics.Clinic",
        on_delete=models.PROTECT,
        related_name="+",
    )
    key = models.CharField(max_length=100)
    last_value = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "number_sequences"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "key"],
                name="uq_sequence_clinic_key",
            )
        ]

    def __str__(self):
        return f"{self.clinic} - {self.key}: {self.last_value}"
