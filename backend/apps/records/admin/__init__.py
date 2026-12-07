"""Admin registrations for the records app."""

from django.contrib import admin

from apps.records.models import (
    Prescription,
    PrescriptionItem,
    ToothRecord,
    Visit,
)


class PrescriptionItemInline(admin.TabularInline):
    model = PrescriptionItem
    extra = 0
    fields = ("medicine_name", "dosage", "frequency", "duration", "instructions")


@admin.register(Visit)
class VisitAdmin(admin.ModelAdmin):
    list_display = ("patient", "dentist", "visit_date", "chief_complaint", "clinic")
    list_filter = ("visit_date",)
    search_fields = (
        "patient__first_name",
        "patient__last_name",
        "patient__patient_code",
    )
    autocomplete_fields = ("patient", "dentist", "appointment", "clinic")
    date_hierarchy = "visit_date"


@admin.register(ToothRecord)
class ToothRecordAdmin(admin.ModelAdmin):
    list_display = ("patient", "tooth_number", "surface", "condition", "is_active")
    list_filter = ("condition", "surface", "is_active")
    search_fields = ("patient__first_name", "patient__last_name", "tooth_number")
    autocomplete_fields = ("patient", "visit", "recorded_by", "clinic")


@admin.register(Prescription)
class PrescriptionAdmin(admin.ModelAdmin):
    list_display = ("patient", "dentist", "issued_on", "clinic")
    list_filter = ("issued_on",)
    search_fields = (
        "patient__first_name",
        "patient__last_name",
        "patient__patient_code",
    )
    autocomplete_fields = ("patient", "dentist", "visit", "clinic")
    inlines = [PrescriptionItemInline]
