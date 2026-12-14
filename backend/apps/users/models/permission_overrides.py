"""Per-user permission grants and denials on top of a role template."""

from django.db import models

from apps.users.models.roles import Permission
from apps.users.models.users import User
from apps.utils.models.base_model import TimeStampedModel


class UserPermissionOverride(TimeStampedModel):
    class Effect(models.TextChoices):
        ALLOW = "allow", "Allow"
        DENY = "deny", "Deny"

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="permission_overrides",
    )
    permission = models.ForeignKey(
        Permission,
        on_delete=models.PROTECT,
        related_name="+",
    )
    effect = models.CharField(
        max_length=10,
        choices=Effect.choices,
        default=Effect.ALLOW,
    )

    class Meta:
        db_table = "user_permission_overrides"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "permission"],
                name="uq_user_permission_override",
            )
        ]

    def __str__(self):
        return f"{self.user} - {self.permission} ({self.effect})"
