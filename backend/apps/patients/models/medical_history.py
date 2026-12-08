"""Patient medical history entries."""

from django.db import models

from apps.utils.models.base_model import ClinicScopedModel


class PatientMedicalHistory(ClinicScopedModel):
    class EntryType(models.TextChoices):
        ALLERGY = "allergy", "Allergy"
        CONDITION = "condition", "Condition"
        MEDICATION = "medication", "Medication"
        SURGERY = "surgery", "Surgery"
        OTHER = "other", "Other"

    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="medical_history",
    )
    type = models.CharField(max_length=20, choices=EntryType.choices)
    title = models.CharField(max_length=200)
    details = models.TextField(blank=True)
    noted_on = models.DateField(null=True, blank=True)
    recorded_by = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="+",
        null=True,
        blank=True,
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "patient_medical_history"
        ordering = ["-noted_on", "-created_at"]
        indexes = [
            models.Index(fields=["patient"], name="idx_pmh_patient"),
        ]

    def __str__(self):
        return f"{self.patient} - {self.title}"
