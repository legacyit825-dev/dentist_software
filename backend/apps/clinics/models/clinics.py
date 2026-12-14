"""Models for the clinics app."""

from django.db import models

from apps.utils.models.base_model import SoftDeleteModel
from apps.utils.xlib.slugs import unique_slugify


class Clinic(SoftDeleteModel):
    slug = models.SlugField(max_length=150, unique=True)
    name = models.CharField(max_length=200)
    address = models.CharField(max_length=255, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    logo_path = models.CharField(max_length=255, blank=True)
    registration_number = models.CharField(max_length=100, blank=True)
    tax_id = models.CharField(max_length=100, blank=True)
    website = models.URLField(blank=True)
    timezone = models.CharField(max_length=64, default="UTC")
    billing_email = models.EmailField(blank=True)
    billing_phone = models.CharField(max_length=30, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta(SoftDeleteModel.Meta):
        db_table = "clinics"

    def save(self, *args, **kwargs):
        if not self.slug:
            unique_slugify(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name
