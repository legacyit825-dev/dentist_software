"""Admin registrations for the services app."""

from django.contrib import admin

from apps.services.models import Service


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("name", "clinic", "price", "duration_minutes", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "clinic__name")
    autocomplete_fields = ("clinic",)
