"""Admin registration for platform audit entries."""

from django.contrib import admin

from apps.platform_admin.models import AuditLog


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = (
        "action",
        "actor",
        "target_type",
        "target_id",
        "clinic",
        "created_at",
    )
    list_filter = ("action", "target_type", "clinic")
    search_fields = ("action", "target_id", "actor__email")
    readonly_fields = (
        "actor",
        "action",
        "target_type",
        "target_id",
        "clinic",
        "metadata",
        "ip_address",
        "created_at",
        "updated_at",
    )
