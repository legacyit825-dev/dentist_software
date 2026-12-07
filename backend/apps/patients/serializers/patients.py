"""Patient serializers."""

from rest_framework import serializers

from apps.patients.models import Patient, PatientMedicalHistory


class PatientMedicalHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientMedicalHistory
        fields = (
            "id",
            "clinic",
            "patient",
            "type",
            "title",
            "details",
            "noted_on",
            "recorded_by",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "patient",
            "recorded_by",
            "created_at",
            "updated_at",
        )


class PatientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Patient
        fields = (
            "id",
            "clinic",
            "slug",
            "patient_code",
            "first_name",
            "last_name",
            "gender",
            "date_of_birth",
            "phone",
            "email",
            "address",
            "emergency_contact_name",
            "emergency_contact_phone",
            "notes",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "slug",
            "patient_code",
            "created_at",
            "updated_at",
        )
