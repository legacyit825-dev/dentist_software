"""In-app and outbound notification records."""

from django.db import models


class Notification(models.Model):
    class Type(models.TextChoices):
        APPOINTMENT = "appointment", "Appointment"
        FOLLOW_UP = "follow_up", "Follow-up"
        LOW_STOCK = "low_stock", "Low stock"
        PAYMENT = "payment", "Payment"
        SYSTEM = "system", "System"

    class Channel(models.TextChoices):
        IN_APP = "in_app", "In-app"
        SMS = "sms", "SMS"
        EMAIL = "email", "Email"

    clinic = models.ForeignKey(
        "clinics.Clinic",
        on_delete=models.PROTECT,
        related_name="+",
    )
    user = models.ForeignKey(
        "users.User",
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    type = models.CharField(
        max_length=20,
        choices=Type.choices,
        default=Type.SYSTEM,
    )
    channel = models.CharField(
        max_length=20,
        choices=Channel.choices,
        default=Channel.IN_APP,
    )
    title = models.CharField(max_length=200)
    message = models.TextField(blank=True)
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "notifications"
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(
                fields=["user", "is_read"],
                name="idx_notif_user_read",
            ),
            models.Index(
                fields=["clinic", "created_at"],
                name="idx_notif_clinic_date",
            ),
        ]

    def mark_read(self):
        if self.is_read:
            return False
        from django.utils import timezone

        self.is_read = True
        self.read_at = timezone.now()
        self.save(update_fields=["is_read", "read_at", "updated_at"])
        return True

    def __str__(self):
        return f"{self.title} -> {self.user}"
