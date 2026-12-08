"""Admin registrations for the appointments app."""

from django.contrib import admin

from apps.appointments.models import Appointment, QueueEntry


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = (
        "patient",
        "dentist",
        "status",
        "type",
        "starts_at",
        "ends_at",
        "clinic",
    )
    list_filter = ("status", "type", "clinic")
    search_fields = (
        "patient__first_name",
        "patient__last_name",
        "patient__patient_code",
    )
    autocomplete_fields = ("patient", "dentist", "service", "booked_by", "clinic")
    date_hierarchy = "starts_at"


@admin.register(QueueEntry)
class QueueEntryAdmin(admin.ModelAdmin):
    list_display = ("queue_date", "queue_number", "patient", "status", "appointment")
    list_filter = ("status", "queue_date")
    search_fields = (
        "patient__first_name",
        "patient__last_name",
        "patient__patient_code",
    )
    autocomplete_fields = ("patient", "appointment", "clinic")
