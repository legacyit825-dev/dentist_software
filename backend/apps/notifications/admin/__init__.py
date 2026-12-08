"""Admin registrations for the notifications app."""

from django.contrib import admin

from apps.notifications.models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "user",
        "type",
        "channel",
        "is_read",
        "created_at",
    )
    list_filter = ("type", "channel", "is_read")
    search_fields = ("title", "user__email", "user__name")
    autocomplete_fields = ("user", "clinic")
    readonly_fields = ("read_at", "created_at", "updated_at")
