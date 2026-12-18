"""Treatment and follow-up serializers."""

from django.utils import timezone
from rest_framework import serializers

from apps.treatments.models import FollowUp, Treatment
from apps.utils.xlib.validators import (
    is_valid_tooth_number,
    normalize_choice_value,
    normalize_tooth_number,
)


def _ensure_same_clinic(clinic, **related):
    for label, obj in related.items():
        if obj is not None and obj.clinic_id != clinic.pk:
            raise serializers.ValidationError(
                {label: f"The {label} does not belong to your clinic."}
            )


class TreatmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Treatment
        fields = (
            "id",
            "clinic",
            "slug",
            "patient",
            "visit",
            "service",
            "dentist",
            "tooth_number",
            "status",
            "cost",
            "planned_on",
            "completed_on",
            "notes",
            "followup_advice",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "clinic", "slug", "created_at", "updated_at")

    def to_internal_value(self, data):
        if hasattr(data, "items"):
            data = dict(data.items())
        else:
            return super().to_internal_value(data)

        if "status" in data and isinstance(data["status"], str):
            data["status"] = normalize_choice_value(data["status"])
        if "tooth_number" in data:
            data["tooth_number"] = normalize_tooth_number(data["tooth_number"])
        return super().to_internal_value(data)

    def validate_tooth_number(self, value):
        if not is_valid_tooth_number(value):
            raise serializers.ValidationError(
                "Tooth number must be between 1 and 32."
            )
        return value

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance

        patient = attrs.get("patient", getattr(instance, "patient", None))
        visit = attrs.get("visit", getattr(instance, "visit", None))
        service = attrs.get("service", getattr(instance, "service", None))
        dentist = attrs.get("dentist", getattr(instance, "dentist", None))

        _ensure_same_clinic(
            clinic,
            patient=patient,
            visit=visit,
            service=service,
            dentist=dentist,
        )

        if visit is not None and patient is not None and visit.patient_id != patient.pk:
            raise serializers.ValidationError(
                {"patient": "Does not match the visit's patient."}
            )

        if instance is None and service is not None and "cost" not in attrs:
            attrs["cost"] = service.price

        status = attrs.get("status", getattr(instance, "status", None))
        if status == Treatment.Status.COMPLETED:
            completed_on = attrs.get(
                "completed_on",
                getattr(instance, "completed_on", None),
            )
            if not completed_on:
                attrs["completed_on"] = timezone.localdate()

        return attrs


class FollowUpSerializer(serializers.ModelSerializer):
    class Meta:
        model = FollowUp
        fields = (
            "id",
            "clinic",
            "visit",
            "patient",
            "suggested_by",
            "appointment",
            "suggested_date",
            "reason",
            "status",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "suggested_by",
            "status",
            "created_at",
            "updated_at",
        )

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance

        visit = attrs.get("visit", getattr(instance, "visit", None))
        patient = attrs.get("patient", getattr(instance, "patient", None))
        appointment = attrs.get(
            "appointment",
            getattr(instance, "appointment", None),
        )

        _ensure_same_clinic(
            clinic,
            visit=visit,
            patient=patient,
            appointment=appointment,
        )

        if visit is not None and patient is not None and visit.patient_id != patient.pk:
            raise serializers.ValidationError(
                {"patient": "Does not match the visit's patient."}
            )
        if (
            appointment is not None
            and patient is not None
            and appointment.patient_id != patient.pk
        ):
            raise serializers.ValidationError(
                {"patient": "Does not match the appointment's patient."}
            )
        return attrs
