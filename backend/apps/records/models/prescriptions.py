"""Prescriptions and their line items."""

from django.db import models

from apps.utils.models.base_model import (
    ClinicScopedSoftDeleteModel,
    TimeStampedModel,
)
from apps.utils.xlib.slugs import unique_slugify


class Prescription(ClinicScopedSoftDeleteModel):
    slug = models.SlugField(max_length=150)
    visit = models.ForeignKey(
        "records.Visit",
        on_delete=models.PROTECT,
        related_name="prescriptions",
    )
    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="prescriptions",
    )
    dentist = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="prescriptions_as_dentist",
    )
    issued_on = models.DateField()
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "prescriptions"
        ordering = ["-issued_on", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_prescriptions_clinic_slug",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            name = self.patient.first_name if self.patient_id else "rx"
            stamp = self.issued_on.isoformat() if self.issued_on else ""
            unique_slugify(
                self,
                f"{name}-rx-{stamp}",
                scope={"clinic": self.clinic},
            )
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Rx {self.patient} - {self.issued_on}"


class PrescriptionItem(TimeStampedModel):
    prescription = models.ForeignKey(
        Prescription,
        on_delete=models.CASCADE,
        related_name="items",
    )
    medicine_name = models.CharField(max_length=200)
    dosage = models.CharField(max_length=100, blank=True)
    frequency = models.CharField(max_length=100, blank=True)
    duration = models.CharField(max_length=100, blank=True)
    instructions = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = "prescription_items"
        ordering = ["id"]

    def __str__(self):
        return self.medicine_name
