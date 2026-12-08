"""Reusable ViewSet mixins."""

from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied


class SerializerMixin:
    serializer_map: dict[str, type[serializers.Serializer]] = {}

    def get_serializer_class(self):
        return self.serializer_map.get(self.action, super().get_serializer_class())


class ClinicScopedViewSetMixin:
    """Scope querysets and creates to the requesting user's clinic."""

    def get_clinic(self):
        clinic = getattr(self.request.user, "clinic", None)
        if clinic is None:
            raise PermissionDenied("This account is not attached to a clinic.")
        return clinic

    def get_queryset(self):
        return super().get_queryset().filter(clinic=self.get_clinic())

    def perform_create(self, serializer):
        serializer.save(clinic=self.get_clinic())
