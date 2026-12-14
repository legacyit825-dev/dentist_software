"""Platform administration audit trail."""

from django.db import models

from apps.utils.models.base_model import TimeStampedModel


class AuditLog(TimeStampedModel):
    actor = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="platform_audit_logs",
        null=True,
        blank=True,
    )
    action = models.CharField(max_length=100)
    target_type = models.CharField(max_length=100, blank=True)
    target_id = models.CharField(max_length=100, blank=True)
    clinic = models.ForeignKey(
        "clinics.Clinic",
        on_delete=models.SET_NULL,
        related_name="+",
        null=True,
        blank=True,
    )
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        db_table = "platform_audit_logs"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["target_type", "target_id"],
                name="idx_audit_target",
            ),
            models.Index(fields=["clinic"], name="idx_audit_clinic"),
        ]

    def __str__(self):
        return f"{self.action} {self.target_type}:{self.target_id}"
