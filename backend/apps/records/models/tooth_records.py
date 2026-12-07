"""Dental chart: one row per tooth finding, newest row = current state."""

from django.db import models

from apps.utils.models.base_model import ClinicScopedModel


class ToothRecord(ClinicScopedModel):
    class Surface(models.TextChoices):
        MESIAL = "mesial", "Mesial"
        DISTAL = "distal", "Distal"
        OCCLUSAL = "occlusal", "Occlusal"
        BUCCAL = "buccal", "Buccal"
        LINGUAL = "lingual", "Lingual"
        WHOLE = "whole", "Whole"

    class Condition(models.TextChoices):
        HEALTHY = "healthy", "Healthy"
        CAVITY = "cavity", "Cavity"
        FILLED = "filled", "Filled"
        CROWNED = "crowned", "Crowned"
        ROOT_CANAL = "root_canal", "Root canal"
        MISSING = "missing", "Missing"
        EXTRACTED = "extracted", "Extracted"
        IMPLANT = "implant", "Implant"
        FRACTURED = "fractured", "Fractured"
        OTHER = "other", "Other"

    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="tooth_records",
    )
    visit = models.ForeignKey(
        "records.Visit",
        on_delete=models.PROTECT,
        related_name="tooth_records",
        null=True,
        blank=True,
    )
    tooth_number = models.CharField(max_length=3)
    surface = models.CharField(
        max_length=20,
        choices=Surface.choices,
        null=True,
        blank=True,
    )
    condition = models.CharField(
        max_length=20,
        choices=Condition.choices,
        default=Condition.HEALTHY,
    )
    notes = models.CharField(max_length=255, blank=True)
    recorded_by = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="+",
        null=True,
        blank=True,
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "tooth_records"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["patient", "tooth_number"],
                name="idx_tooth_patient",
            )
        ]

    def __str__(self):
        return f"Tooth {self.tooth_number} - {self.condition}"
