"""Clinic profile endpoints."""

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import SAFE_METHODS
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.clinics.serializers.clinics import ClinicSerializer


class ClinicProfileView(APIView):
    """Read or update the requesting user's clinic."""

    serializer_class = ClinicSerializer

    def get_required_permission_slug(self):
        if self.request.method in SAFE_METHODS:
            return "clinic-view"
        return "clinic-manage"

    def _clinic(self):
        clinic = getattr(self.request.user, "clinic", None)
        if clinic is None:
            raise PermissionDenied(
                "This account is not attached to a clinic."
            )
        return clinic

    @extend_schema(
        tags=["Clinic"],
        responses=ClinicSerializer,
    )
    def get(self, request):
        return Response(ClinicSerializer(self._clinic()).data)

    @extend_schema(
        tags=["Clinic"],
        request=ClinicSerializer,
        responses=ClinicSerializer,
    )
    def patch(self, request):
        serializer = ClinicSerializer(
            self._clinic(),
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)
