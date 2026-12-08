"""Admin registrations for the patients app."""

from django.contrib import admin

from apps.patients.models import Patient, PatientMedicalHistory


class PatientMedicalHistoryInline(admin.TabularInline):
    model = PatientMedicalHistory
    extra = 0
    fields = ("type", "title", "details", "noted_on", "recorded_by", "is_active")


@admin.register(Patient)
class PatientAdmin(admin.ModelAdmin):
    list_display = (
        "patient_code",
        "first_name",
        "last_name",
        "clinic",
        "phone",
        "is_active",
    )
    list_filter = ("is_active", "gender")
    search_fields = ("first_name", "last_name", "patient_code", "phone", "email")
    autocomplete_fields = ("clinic",)
    inlines = [PatientMedicalHistoryInline]


@admin.register(PatientMedicalHistory)
class PatientMedicalHistoryAdmin(admin.ModelAdmin):
    list_display = ("patient", "type", "title", "noted_on", "is_active")
    list_filter = ("type", "is_active")
    search_fields = ("title", "patient__first_name", "patient__last_name")
    autocomplete_fields = ("patient", "recorded_by")
