"""Admin registrations for the clinics app."""

from django.contrib import admin

from apps.clinics.models import Clinic


@admin.register(Clinic)
class ClinicAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "phone", "email", "is_active")
    search_fields = ("name", "slug", "phone", "email")
