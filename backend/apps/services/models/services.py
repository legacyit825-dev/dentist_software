"""Models for the services app (the clinic price list)."""

from django.db import models

from apps.utils.models.base_model import ClinicScopedSoftDeleteModel
from apps.utils.xlib.slugs import unique_slugify


class Service(ClinicScopedSoftDeleteModel):
    slug = models.SlugField(max_length=150)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    duration_minutes = models.PositiveSmallIntegerField(default=30)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "services"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_services_clinic_slug",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            unique_slugify(self, self.name, scope={"clinic": self.clinic})
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name
