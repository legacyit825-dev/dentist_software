"""Clinic subscriptions: the active row is the clinic's current plan."""

from django.db import models

from apps.utils.models.base_model import TimeStampedModel


class Subscription(TimeStampedModel):
    class BillingCycle(models.TextChoices):
        MONTHLY = "monthly", "Monthly"
        YEARLY = "yearly", "Yearly"

    class Status(models.TextChoices):
        TRIALING = "trialing", "Trialing"
        ACTIVE = "active", "Active"
        EXPIRED = "expired", "Expired"
        CANCELLED = "cancelled", "Cancelled"

    ACTIVE_STATUSES = (Status.TRIALING, Status.ACTIVE)

    clinic = models.ForeignKey(
        "clinics.Clinic",
        on_delete=models.PROTECT,
        related_name="subscriptions",
    )
    plan = models.ForeignKey(
        "subscriptions.Plan",
        on_delete=models.PROTECT,
        related_name="subscriptions",
    )
    billing_cycle = models.CharField(
        max_length=20,
        choices=BillingCycle.choices,
        default=BillingCycle.MONTHLY,
    )
    price_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    starts_on = models.DateField()
    ends_on = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
    )

    class Meta:
        db_table = "subscriptions"
        ordering = ["-starts_on", "-id"]
        indexes = [
            models.Index(
                fields=["clinic", "status"],
                name="idx_sub_clinic_status",
            )
        ]

    def __str__(self):
        return f"{self.clinic} - {self.plan} ({self.status})"
