"""Reusable ViewSet mixins."""

from rest_framework import serializers


class SerializerMixin:
    serializer_map: dict[str, type[serializers.Serializer]] = {}

    def get_serializer_class(self):
        return self.serializer_map.get(self.action, super().get_serializer_class())
