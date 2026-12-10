"""Clinical record endpoints."""

from drf_spectacular.utils import extend_schema
from rest_framework import filters, viewsets

from apps.records.models import Prescription, ToothRecord, Visit
from apps.records.serializers.records import (
    PrescriptionSerializer,
    ToothRecordSerializer,
    VisitSerializer,
)
from apps.utils.commons.mixins import ClinicScopedViewSetMixin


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
        if params.get("patient"):
            queryset = queryset.filter(patient_id=params["patient"])
        if params.get("dentist"):
            queryset = queryset.filter(dentist_id=params["dentist"])
        if params.get("date"):
            queryset = queryset.filter(visit_date=params["date"])
        return queryset


@extend_schema(tags=["Records"])
class ToothRecordViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "records"
    queryset = ToothRecord.objects.select_related("patient", "visit")
    serializer_class = ToothRecordSerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["created_at", "tooth_number"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params
        if params.get("patient"):
            queryset = queryset.filter(patient_id=params["patient"])
        if params.get("visit"):
            queryset = queryset.filter(visit_id=params["visit"])
        if params.get("tooth_number"):
            queryset = queryset.filter(tooth_number=params["tooth_number"])
        return queryset

    def perform_create(self, serializer):
        serializer.save(
            clinic=self.get_clinic(),
            recorded_by=self.request.user,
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
        if params.get("patient"):
            queryset = queryset.filter(patient_id=params["patient"])
        if params.get("visit"):
            queryset = queryset.filter(visit_id=params["visit"])
        return queryset
