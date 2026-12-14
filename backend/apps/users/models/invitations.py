"""Staff invitations: a pending account bound to a clinic and role."""

import secrets

from django.db import models
from django.utils import timezone

from apps.users.models.roles import Role
from apps.users.models.users import User
from apps.utils.models.base_model import TimeStampedModel


def _new_token():
    return secrets.token_urlsafe(32)


class Invitation(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ACCEPTED = "accepted", "Accepted"
        REVOKED = "revoked", "Revoked"
        EXPIRED = "expired", "Expired"

    clinic = models.ForeignKey(
        "clinics.Clinic",
        on_delete=models.CASCADE,
        related_name="invitations",
    )
    email = models.EmailField()
    name = models.CharField(max_length=150, blank=True)
    role = models.ForeignKey(
        Role,
        on_delete=models.PROTECT,
        related_name="invitations",
    )
    invited_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="invitations_sent",
        null=True,
        blank=True,
    )
    token = models.CharField(
        max_length=64,
        unique=True,
        default=_new_token,
        editable=False,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    permission_overrides = models.JSONField(default=dict, blank=True)
    expires_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True, blank=True)
    accepted_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="invitations_accepted",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "invitations"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["clinic", "status"],
                name="idx_invitations_clinic_status",
            ),
            models.Index(fields=["email"], name="idx_invitations_email"),
        ]

    def is_expired(self):
        return self.expires_at <= timezone.now()

    def mark_expired(self):
        if self.status == self.Status.PENDING and self.is_expired():
            self.status = self.Status.EXPIRED
            self.save(update_fields=["status", "updated_at"])

    def __str__(self):
        return f"{self.email} -> {self.clinic} ({self.status})"
