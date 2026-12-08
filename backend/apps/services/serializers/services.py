"""Service serializers."""

from rest_framework import serializers

from apps.services.models import Service


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = (
            "id",
            "clinic",
            "slug",
            "name",
            "description",
            "price",
            "duration_minutes",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "slug",
            "created_at",
            "updated_at",
        )
