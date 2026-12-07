"""Admin registrations for the treatments app."""

from django.contrib import admin

from apps.treatments.models import FollowUp, Treatment


@admin.register(Treatment)
class TreatmentAdmin(admin.ModelAdmin):
    list_display = (
        "patient",
        "service",
        "status",
        "cost",
        "dentist",
        "planned_on",
        "completed_on",
    )
    list_filter = ("status",)
    search_fields = ("patient__first_name", "patient__last_name", "service__name")
    autocomplete_fields = ("patient", "dentist", "service", "visit", "clinic")


@admin.register(FollowUp)
class FollowUpAdmin(admin.ModelAdmin):
    list_display = ("patient", "visit", "status", "suggested_date", "suggested_by")
    list_filter = ("status",)
    search_fields = ("patient__first_name", "patient__last_name")
    autocomplete_fields = (
        "patient",
        "visit",
        "suggested_by",
        "appointment",
        "clinic",
    )
