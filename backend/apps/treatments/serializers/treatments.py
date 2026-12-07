"""Treatment and follow-up serializers."""

from django.utils import timezone
from rest_framework import serializers

from apps.treatments.models import FollowUp, Treatment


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
