"""Clinical record serializers."""

from rest_framework import serializers

from apps.records.models import (
    Prescription,
    PrescriptionItem,
    ToothRecord,
    Visit,
)


def _ensure_same_clinic(clinic, **related):
    for label, obj in related.items():
        if obj is not None and obj.clinic_id != clinic.pk:
            raise serializers.ValidationError(
                {label: f"The {label} does not belong to your clinic."}
            )


class VisitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Visit
        fields = (
            "id",
            "clinic",
            "slug",
            "appointment",
            "patient",
            "dentist",
            "visit_date",
            "chief_complaint",
            "diagnosis",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "clinic", "slug", "created_at", "updated_at")

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance
        patient = attrs.get("patient", getattr(instance, "patient", None))
        dentist = attrs.get("dentist", getattr(instance, "dentist", None))
        appointment = attrs.get(
            "appointment",
            getattr(instance, "appointment", None),
        )

        _ensure_same_clinic(
            clinic,
            patient=patient,
            dentist=dentist,
            appointment=appointment,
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


class ToothRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = ToothRecord
        fields = (
            "id",
            "clinic",
            "patient",
            "visit",
            "tooth_number",
            "surface",
            "condition",
            "notes",
            "recorded_by",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "recorded_by",
            "created_at",
            "updated_at",
        )

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance
        patient = attrs.get("patient", getattr(instance, "patient", None))
        visit = attrs.get("visit", getattr(instance, "visit", None))

        _ensure_same_clinic(clinic, patient=patient, visit=visit)

        if visit is not None and patient is not None and visit.patient_id != patient.pk:
            raise serializers.ValidationError(
                {"patient": "Does not match the visit's patient."}
            )
        return attrs


class PrescriptionItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = PrescriptionItem
        fields = (
            "id",
            "medicine_name",
            "dosage",
            "frequency",
            "duration",
            "instructions",
        )
        read_only_fields = ("id",)


class PrescriptionSerializer(serializers.ModelSerializer):
    items = PrescriptionItemSerializer(many=True, required=False)

    class Meta:
        model = Prescription
        fields = (
            "id",
            "clinic",
            "slug",
            "visit",
            "patient",
            "dentist",
            "issued_on",
            "notes",
            "items",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "clinic", "slug", "created_at", "updated_at")

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance
        visit = attrs.get("visit", getattr(instance, "visit", None))
        patient = attrs.get("patient", getattr(instance, "patient", None))
        dentist = attrs.get("dentist", getattr(instance, "dentist", None))

        _ensure_same_clinic(
            clinic,
            visit=visit,
            patient=patient,
            dentist=dentist,
        )

        if visit is not None and patient is not None and visit.patient_id != patient.pk:
            raise serializers.ValidationError(
                {"patient": "Does not match the visit's patient."}
            )
        return attrs

    def create(self, validated_data):
        items = validated_data.pop("items", [])
        prescription = Prescription.objects.create(**validated_data)
        for item in items:
            PrescriptionItem.objects.create(prescription=prescription, **item)
        return prescription

    def update(self, instance, validated_data):
        items = validated_data.pop("items", None)
        instance = super().update(instance, validated_data)
        if items is not None:
            instance.items.all().delete()
            for item in items:
                PrescriptionItem.objects.create(prescription=instance, **item)
        return instance
