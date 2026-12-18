"""Clinical record endpoints."""

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import filters, viewsets
from rest_framework.exceptions import ValidationError

from apps.records.models import Prescription, ToothRecord, Visit
from apps.records.serializers.records import (
    PrescriptionSerializer,
    ToothRecordSerializer,
    VisitSerializer,
)
from apps.subscriptions.services.plans import can_add_visit
from apps.utils.commons.mixins import ClinicScopedViewSetMixin
from apps.utils.commons.query import parse_date_param, parse_int

VISIT_LIST_PARAMS = [
    OpenApiParameter("patient", OpenApiTypes.INT, required=False),
    OpenApiParameter("dentist", OpenApiTypes.INT, required=False),
    OpenApiParameter(
        "date",
        OpenApiTypes.DATE,
        required=False,
        description="Visit day (YYYY-MM-DD).",
    ),
]
TOOTH_LIST_PARAMS = [
    OpenApiParameter("patient", OpenApiTypes.INT, required=False),
    OpenApiParameter("visit", OpenApiTypes.INT, required=False),
    OpenApiParameter("tooth_number", OpenApiTypes.INT, required=False),
]
PRESCRIPTION_LIST_PARAMS = [
    OpenApiParameter("patient", OpenApiTypes.INT, required=False),
    OpenApiParameter("visit", OpenApiTypes.INT, required=False),
]


@extend_schema_view(list=extend_schema(parameters=VISIT_LIST_PARAMS))
@extend_schema(tags=["Records"])
class VisitViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "records"
    queryset = Visit.objects.select_related("patient", "dentist", "appointment")
    serializer_class = VisitSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = [
        "patient__first_name",
        "patient__last_name",
        "patient__patient_code",
        "chief_complaint",
        "diagnosis",
    ]
    ordering_fields = ["visit_date", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        patient = parse_int(params, "patient")
        dentist = parse_int(params, "dentist")
        date = parse_date_param(params, "date")

        if patient is not None:
            queryset = queryset.filter(patient_id=patient)
        if dentist is not None:
            queryset = queryset.filter(dentist_id=dentist)
        if date:
            queryset = queryset.filter(visit_date=date)
        return queryset

    def perform_create(self, serializer):
        clinic = self.get_clinic()
        visit_date = serializer.validated_data.get("visit_date")
        if not can_add_visit(clinic, visit_date):
            raise ValidationError(
                {"detail": "Your plan's monthly visit limit has been reached."}
            )
        serializer.save(clinic=clinic)


@extend_schema_view(list=extend_schema(parameters=TOOTH_LIST_PARAMS))
@extend_schema(tags=["Records"])
class ToothRecordViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "records"
    queryset = ToothRecord.objects.select_related("patient", "visit")
    serializer_class = ToothRecordSerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["created_at", "id", "tooth_number"]
    ordering = ["-created_at", "-id"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        patient = parse_int(params, "patient")
        visit = parse_int(params, "visit")
        tooth_number = parse_int(params, "tooth_number")

        if patient is not None:
            queryset = queryset.filter(patient_id=patient)
        if visit is not None:
            queryset = queryset.filter(visit_id=visit)
        if tooth_number is not None:
            queryset = queryset.filter(tooth_number=tooth_number)
        return queryset

    def perform_create(self, serializer):
        serializer.save(
            clinic=self.get_clinic(),
            recorded_by=self.request.user,
        )


@extend_schema_view(
    list=extend_schema(parameters=PRESCRIPTION_LIST_PARAMS)
)
@extend_schema(tags=["Records"])
class PrescriptionViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "records"
    queryset = Prescription.objects.select_related(
        "patient",
        "dentist",
        "visit",
    ).prefetch_related("items")
    serializer_class = PrescriptionSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = [
        "patient__first_name",
        "patient__last_name",
        "patient__patient_code",
    ]
    ordering_fields = ["issued_on", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        patient = parse_int(params, "patient")
        visit = parse_int(params, "visit")

        if patient is not None:
            queryset = queryset.filter(patient_id=patient)
        if visit is not None:
            queryset = queryset.filter(visit_id=visit)
        return queryset
