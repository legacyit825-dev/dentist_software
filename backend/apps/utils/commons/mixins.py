"""Reusable ViewSet mixins."""

from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied


class SerializerMixin:
    serializer_map: dict[str, type[serializers.Serializer]] = {}

    def get_serializer_class(self):
        return self.serializer_map.get(self.action, super().get_serializer_class())


class ModulePermissionMixin:
    """Derive the permission slug required by the current viewset action."""

    module: str | None = None
    permission_map: dict[str, str] = {}

    def get_required_permission_slug(self):
        if not self.module:
            return None
        if self.action in self.permission_map:
            return self.permission_map[self.action]
        method = getattr(self.request, "method", "").upper()
        if self.action in ("list", "retrieve") or method in (
            "GET",
            "HEAD",
            "OPTIONS",
        ):
            return f"{self.module}-view"
        return f"{self.module}-manage"


class ClinicScopedViewSetMixin(ModulePermissionMixin):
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
