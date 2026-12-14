"""Clinic profile serializers."""

from rest_framework import serializers

from apps.clinics.models import Clinic


class ClinicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Clinic
        fields = (
            "id",
            "slug",
            "name",
            "address",
            "phone",
            "email",
            "logo_path",
            "registration_number",
            "tax_id",
            "website",
            "timezone",
            "billing_email",
            "billing_phone",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "slug",
            "is_active",
            "created_at",
            "updated_at",
        )
