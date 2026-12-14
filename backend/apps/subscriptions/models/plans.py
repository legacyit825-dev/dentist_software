"""Subscription plan model and feature flags."""

from django.db import models

from apps.utils.models.base_model import BaseModel
from apps.utils.xlib.slugs import unique_slugify


class Plan(BaseModel):
    class DashboardLevel(models.TextChoices):
        BASIC = "basic", "Basic"
        ADVANCED = "advanced", "Advanced"

    class ReportsLevel(models.TextChoices):
        NONE = "none", "None"
        REVENUE = "revenue", "Revenue"
        FULL = "full", "Full"

    class BackupFrequency(models.TextChoices):
        WEEKLY = "weekly", "Weekly"
        DAILY = "daily", "Daily"

    class SupportLevel(models.TextChoices):
        EMAIL = "email", "Email"
        EMAIL_PHONE = "email_phone", "Email + Phone"
        PRIORITY = "priority", "Priority"

    slug = models.SlugField(max_length=100, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    price_monthly = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    price_yearly = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )

    max_staff = models.PositiveIntegerField(
        null=True, blank=True, help_text="NULL = unlimited"
    )
    max_patients = models.PositiveIntegerField(
        null=True, blank=True, help_text="NULL = unlimited"
    )
    max_visits_per_month = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Clinical visits per calendar month. NULL = unlimited.",
    )

    sms_enabled = models.BooleanField(default=False)
    followup_reminders = models.BooleanField(default=False)
    inventory_enabled = models.BooleanField(default=False)
    staff_alerts_enabled = models.BooleanField(default=False)

    dashboard_level = models.CharField(
        max_length=20,
        choices=DashboardLevel.choices,
        default=DashboardLevel.BASIC,
    )
    reports_level = models.CharField(
        max_length=20,
        choices=ReportsLevel.choices,
        default=ReportsLevel.NONE,
    )
    backup_frequency = models.CharField(
        max_length=20,
        choices=BackupFrequency.choices,
        default=BackupFrequency.WEEKLY,
    )
    support_level = models.CharField(
        max_length=20,
        choices=SupportLevel.choices,
        default=SupportLevel.EMAIL,
    )

    is_active = models.BooleanField(default=True)

    class Meta(BaseModel.Meta):
        db_table = "plans"

    def save(self, *args, **kwargs):
        if not self.slug:
            unique_slugify(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name
