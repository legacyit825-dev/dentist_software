"""Treatment model (planned and completed dental work)."""

from django.db import models

from apps.utils.models.base_model import ClinicScopedSoftDeleteModel
from apps.utils.xlib.slugs import unique_slugify


class Treatment(ClinicScopedSoftDeleteModel):
    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        IN_PROGRESS = "in_progress", "In progress"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    slug = models.SlugField(max_length=150)
    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="treatments",
    )
    visit = models.ForeignKey(
        "records.Visit",
        on_delete=models.PROTECT,
        related_name="treatments",
        null=True,
        blank=True,
    )
    service = models.ForeignKey(
        "services.Service",
        on_delete=models.PROTECT,
        related_name="treatments",
    )
    dentist = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="treatments_as_dentist",
    )
    tooth_number = models.CharField(max_length=3, blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PLANNED,
    )
    cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    planned_on = models.DateField(null=True, blank=True)
    completed_on = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    followup_advice = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = "treatments"
        ordering = ["-planned_on", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_treatments_clinic_slug",
            )
        ]
        indexes = [
            models.Index(
                fields=["patient", "status"],
                name="idx_treatments_patient",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            patient_name = self.patient.first_name if self.patient_id else "treatment"
            service_name = self.service.name if self.service_id else ""
            unique_slugify(
                self,
                f"{patient_name}-{service_name}".strip("-"),
                scope={"clinic": self.clinic},
            )
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.service} for {self.patient} ({self.status})"
