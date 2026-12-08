"""Notification serializers."""

from rest_framework import serializers

from apps.notifications.models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = (
            "id",
            "clinic",
            "user",
            "type",
            "channel",
            "title",
            "message",
            "is_read",
            "read_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
