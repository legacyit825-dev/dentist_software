"""Appointment and queue serializers."""

from datetime import timedelta

from rest_framework import serializers

from apps.appointments.models import Appointment, QueueEntry
from apps.appointments.services.availability import has_conflict


class AppointmentSerializer(serializers.ModelSerializer):
    ends_at = serializers.DateTimeField(required=False)

    class Meta:
        model = Appointment
        fields = (
            "id",
            "clinic",
            "slug",
            "patient",
            "dentist",
            "service",
            "booked_by",
            "type",
            "status",
            "starts_at",
            "ends_at",
            "reason",
            "cancel_reason",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "slug",
            "booked_by",
            "status",
            "created_at",
            "updated_at",
        )

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance

        patient = attrs.get("patient", getattr(instance, "patient", None))
        dentist = attrs.get("dentist", getattr(instance, "dentist", None))
        service = attrs.get("service", getattr(instance, "service", None))
        starts_at = attrs.get("starts_at", getattr(instance, "starts_at", None))
        ends_at = attrs.get("ends_at", getattr(instance, "ends_at", None))

        for label, obj in (
            ("patient", patient),
            ("dentist", dentist),
            ("service", service),
        ):
            if obj is not None and obj.clinic_id != clinic.pk:
                raise serializers.ValidationError(
                    {"related": f"The {label} does not belong to your clinic."}
                )

        if starts_at and not ends_at and service is not None:
            ends_at = starts_at + timedelta(minutes=service.duration_minutes)
            attrs["ends_at"] = ends_at

        if not starts_at or not ends_at:
            raise serializers.ValidationError("starts_at and ends_at are required.")
        if ends_at <= starts_at:
            raise serializers.ValidationError(
                {"ends_at": "ends_at must be after starts_at."}
            )

        if dentist is not None and dentist.role_id:
            if dentist.role.slug != "dentist":
                raise serializers.ValidationError(
                    {"dentist": "The selected user is not a dentist."}
                )

        scheduling_changed = instance is None or any(
            key in attrs for key in ("dentist", "starts_at", "ends_at")
        )
        if scheduling_changed and dentist is not None:
            exclude_pk = instance.pk if instance else None
            if has_conflict(dentist, starts_at, ends_at, exclude_pk=exclude_pk):
                raise serializers.ValidationError(
                    {"starts_at": "This dentist already has an appointment then."}
                )

        return attrs


class QueueEntrySerializer(serializers.ModelSerializer):
    queue_date = serializers.DateField(required=False)

    class Meta:
        model = QueueEntry
        fields = (
            "id",
            "clinic",
            "appointment",
            "patient",
            "queue_date",
            "queue_number",
            "status",
            "checked_in_at",
            "called_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "queue_number",
            "status",
            "checked_in_at",
            "called_at",
            "created_at",
            "updated_at",
        )

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance

        patient = attrs.get("patient", getattr(instance, "patient", None))
        appointment = attrs.get(
            "appointment",
            getattr(instance, "appointment", None),
        )

        if patient is not None and patient.clinic_id != clinic.pk:
            raise serializers.ValidationError(
                {"patient": "The patient does not belong to your clinic."}
            )
        if appointment is not None:
            if appointment.clinic_id != clinic.pk:
                raise serializers.ValidationError(
                    {"appointment": "The appointment does not belong to your clinic."}
                )
            if patient is not None and appointment.patient_id != patient.pk:
                raise serializers.ValidationError(
                    {"patient": "Does not match the appointment's patient."}
                )

        return attrs
