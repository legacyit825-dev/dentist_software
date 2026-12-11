"""Read-only dashboard endpoints."""

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from apps.dashboard.services import stats
from apps.utils.commons.mixins import ClinicScopedViewSetMixin

RANGE_PARAMS = [
    OpenApiParameter(
        "period",
        str,
        enum=["daily", "monthly"],
        required=False,
        description="Bucket size. Defaults to daily.",
    ),
    OpenApiParameter(
        "from",
        OpenApiTypes.DATE,
        required=False,
        description="Start date (YYYY-MM-DD).",
    ),
    OpenApiParameter(
        "to",
        OpenApiTypes.DATE,
        required=False,
        description="End date (YYYY-MM-DD).",
    ),
]


@extend_schema(tags=["Dashboard"])
class DashboardViewSet(ClinicScopedViewSetMixin, viewsets.GenericViewSet):
    module = "dashboard"
    permission_map = {
        "summary": "dashboard-view",
        "appointments": "dashboard-view",
        "patients": "dashboard-view",
        "revenue": "reports-view",
    }

    @extend_schema(
        tags=["Dashboard"],
        responses=OpenApiTypes.OBJECT,
    )
    @action(detail=False, methods=["get"], url_path="summary")
    def summary(self, request):
        return Response(stats.summary(self.get_clinic(), request.user))

    @extend_schema(
        tags=["Dashboard"],
        parameters=RANGE_PARAMS,
        responses=OpenApiTypes.OBJECT,
    )
    @action(detail=False, methods=["get"], url_path="revenue")
    def revenue(self, request):
        clinic = self.get_clinic()
        if not stats.reports_allowed(clinic):
            raise PermissionDenied(
                "Revenue reporting is not included in your plan."
            )
        period = stats.resolve_period(request.query_params)
        start, end = stats.resolve_range(request.query_params, period)
        return Response(stats.revenue_series(clinic, start, end, period))

    def _require_advanced_dashboard(self):
        if stats.dashboard_level(self.get_clinic()) != "advanced":
            raise PermissionDenied(
                "This dashboard view is not included in your plan."
            )

    @extend_schema(
        tags=["Dashboard"],
        responses=OpenApiTypes.OBJECT,
    )
    @action(detail=False, methods=["get"], url_path="appointments")
    def appointments(self, request):
        self._require_advanced_dashboard()
        return Response(stats.appointment_overview(self.get_clinic()))

    @extend_schema(
        tags=["Dashboard"],
        parameters=RANGE_PARAMS,
        responses=OpenApiTypes.OBJECT,
    )
    @action(detail=False, methods=["get"], url_path="patients")
    def patients(self, request):
        self._require_advanced_dashboard()
        clinic = self.get_clinic()
        period = stats.resolve_period(request.query_params)
        start, end = stats.resolve_range(request.query_params, period)
        return Response(
            stats.patient_overview(clinic, start, end, period)
        )
