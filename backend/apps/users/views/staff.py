"""Staff management endpoints."""

from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import filters, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.subscriptions.services.plans import can_add_staff
from apps.users.models import Role, User
from apps.users.serializers.staff import (
    RoleSerializer,
    SetPasswordSerializer,
    StaffSerializer,
)
from apps.utils.commons.mixins import ClinicScopedViewSetMixin, ModulePermissionMixin
from apps.utils.commons.query import parse_bool

STAFF_LIST_PARAMS = [
    OpenApiParameter(
        "role",
        str,
        required=False,
        description="Role slug, e.g. dentist.",
    ),
    OpenApiParameter("is_active", OpenApiTypes.BOOL, required=False),
]


@extend_schema_view(list=extend_schema(parameters=STAFF_LIST_PARAMS))
@extend_schema(tags=["Staff"])
class StaffViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "staff"
    queryset = User.objects.select_related("clinic", "role")
    serializer_class = StaffSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "email", "phone"]
    ordering_fields = ["name", "email", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        role = params.get("role")
        is_active = parse_bool(params, "is_active")

        if role:
            queryset = queryset.filter(role__slug=role)
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)
        return queryset

    def perform_create(self, serializer):
        clinic = self.get_clinic()
        if not can_add_staff(clinic):
            raise ValidationError(
                {"detail": "Your plan's staff limit has been reached."}
            )
        serializer.save(clinic=clinic)

    def _ensure_can_deactivate(self, staff):
        if staff.pk == self.request.user.pk:
            raise ValidationError(
                {"detail": "You cannot deactivate your own account."}
            )
        if staff.role_id and staff.role.slug == "clinic-admin":
            other_admins = User.objects.filter(
                clinic=staff.clinic,
                role__slug="clinic-admin",
                is_active=True,
            ).exclude(pk=staff.pk)
            if not other_admins.exists():
                raise ValidationError(
                    {"detail": "At least one active clinic admin is required."}
                )

    def destroy(self, request, *args, **kwargs):
        staff = self.get_object()
        self._ensure_can_deactivate(staff)
        staff.is_active = False
        staff.deleted_at = timezone.now()
        staff.save(update_fields=["is_active", "deleted_at", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(
        tags=["Staff"],
        request=None,
        responses=StaffSerializer,
    )
    @action(detail=True, methods=["post"], url_path="deactivate")
    def deactivate(self, request, pk=None):
        staff = self.get_object()
        self._ensure_can_deactivate(staff)
        staff.is_active = False
        staff.save(update_fields=["is_active", "updated_at"])
        return Response(self.get_serializer(staff).data)

    @extend_schema(
        tags=["Staff"],
        request=None,
        responses=StaffSerializer,
    )
    @action(detail=True, methods=["post"], url_path="activate")
    def activate(self, request, pk=None):
        staff = self.get_object()
        staff.is_active = True
        staff.save(update_fields=["is_active", "updated_at"])
        return Response(self.get_serializer(staff).data)

    @extend_schema(
        tags=["Staff"],
        request=SetPasswordSerializer,
        responses={204: None},
    )
    @action(detail=True, methods=["post"], url_path="set-password")
    def set_password(self, request, pk=None):
        staff = self.get_object()
        serializer = SetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        staff.set_password(serializer.validated_data["password"])
        staff.save(update_fields=["password", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Staff"])
class RoleViewSet(
    ModulePermissionMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    module = "staff"
    queryset = Role.objects.filter(is_active=True)
    serializer_class = RoleSerializer
