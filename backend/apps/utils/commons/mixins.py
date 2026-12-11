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


class PlanFeatureMixin:
    """Reject requests when the clinic's plan does not enable a feature."""

    plan_feature: str | None = None
    plan_feature_message = "This feature is not included in your clinic's plan."

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not self.plan_feature:
            return
        if getattr(request.user, "is_superuser", False):
            return

        from apps.subscriptions.services.plans import plan_allows

        clinic = getattr(request.user, "clinic", None)
        if clinic is None or not plan_allows(clinic, self.plan_feature):
            raise PermissionDenied(self.plan_feature_message)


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
