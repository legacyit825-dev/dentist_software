"""Visit model: what the dentist records when a patient is seen."""

from django.db import models

from apps.utils.models.base_model import ClinicScopedSoftDeleteModel
from apps.utils.xlib.slugs import unique_slugify


class Visit(ClinicScopedSoftDeleteModel):
    slug = models.SlugField(max_length=150)
    appointment = models.ForeignKey(
        "appointments.Appointment",
        on_delete=models.PROTECT,
        related_name="visits",
        null=True,
        blank=True,
    )
    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="visits",
    )
    dentist = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="visits_as_dentist",
    )
    visit_date = models.DateField()
    chief_complaint = models.CharField(max_length=255, blank=True)
    diagnosis = models.TextField(blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "visits"
        ordering = ["-visit_date", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_visits_clinic_slug",
            )
        ]
        indexes = [
            models.Index(
                fields=["patient", "visit_date"],
                name="idx_visits_patient",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            name = self.patient.first_name if self.patient_id else "visit"
            stamp = self.visit_date.isoformat() if self.visit_date else ""
            unique_slugify(
                self,
                f"{name}-{stamp}",
                scope={"clinic": self.clinic},
            )
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.patient} - {self.visit_date}"
