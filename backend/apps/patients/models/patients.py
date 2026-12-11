"""Patient model."""

from django.db import models

from apps.clinics.services.sequences import allocate_number
from apps.utils.models.base_model import ClinicScopedSoftDeleteModel
from apps.utils.xlib.slugs import unique_slugify


class Patient(ClinicScopedSoftDeleteModel):
    class Gender(models.TextChoices):
        MALE = "male", "Male"
        FEMALE = "female", "Female"
        OTHER = "other", "Other"

    slug = models.SlugField(max_length=150)
    patient_code = models.CharField(max_length=30)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100, blank=True)
    gender = models.CharField(
        max_length=10,
        choices=Gender.choices,
        null=True,
        blank=True,
    )
    date_of_birth = models.DateField(null=True, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    address = models.CharField(max_length=255, blank=True)
    emergency_contact_name = models.CharField(max_length=150, blank=True)
    emergency_contact_phone = models.CharField(max_length=30, blank=True)
    notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "patients"
        ordering = ["first_name", "last_name"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_patients_clinic_slug",
            ),
            models.UniqueConstraint(
                fields=["clinic", "patient_code"],
                name="uq_patients_clinic_code",
            ),
        ]
        indexes = [
            models.Index(fields=["clinic", "phone"], name="idx_patients_phone"),
            models.Index(
                fields=["clinic", "first_name", "last_name"],
                name="idx_patients_name",
            ),
        ]

    def _next_patient_code(self):
        prefix = "P-"
        existing = Patient.all_objects.filter(
            clinic=self.clinic,
            patient_code__startswith=prefix,
        ).values_list("patient_code", flat=True)
        highest = 0
        for code in existing:
            try:
                highest = max(highest, int(code[len(prefix) :]))
            except (TypeError, ValueError):
                continue
        value = allocate_number(self.clinic, "patient", start=highest)
        return f"{prefix}{value:04d}"

    def save(self, *args, **kwargs):
        if not self.slug:
            name = f"{self.first_name} {self.last_name}".strip()
            unique_slugify(self, name, scope={"clinic": self.clinic})
        if not self.patient_code:
            self.patient_code = self._next_patient_code()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.patient_code} - {self.first_name} {self.last_name}".strip()
