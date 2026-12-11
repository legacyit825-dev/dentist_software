"""Patient endpoints."""

from drf_spectacular.utils import extend_schema
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.patients.models import Patient
from apps.patients.serializers.patients import (
    PatientMedicalHistorySerializer,
    PatientSerializer,
)
from apps.subscriptions.services.plans import can_add_patient
from apps.utils.commons.mixins import ClinicScopedViewSetMixin


@extend_schema(tags=["Patients"])
class PatientViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "patients"
    queryset = Patient.objects.select_related("clinic")
    serializer_class = PatientSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["first_name", "last_name", "patient_code", "phone", "email"]

    def perform_create(self, serializer):
        clinic = self.get_clinic()
        if not can_add_patient(clinic):
            raise ValidationError(
                {"detail": "Your plan's patient limit has been reached."}
            )
        serializer.save(clinic=clinic)

    @extend_schema(
        methods=["GET"],
        tags=["Patients"],
        responses=PatientMedicalHistorySerializer(many=True),
    )
    @extend_schema(
        methods=["POST"],
        tags=["Patients"],
        request=PatientMedicalHistorySerializer,
        responses={201: PatientMedicalHistorySerializer},
    )
    @action(detail=True, methods=["get", "post"], url_path="medical-history")
    def medical_history(self, request, pk=None):
        patient = self.get_object()

        if request.method == "GET":
            items = patient.medical_history.all()
            serializer = PatientMedicalHistorySerializer(items, many=True)
            return Response(serializer.data)

        serializer = PatientMedicalHistorySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(
            clinic=self.get_clinic(),
            patient=patient,
            recorded_by=request.user,
        )
        return Response(serializer.data, status=status.HTTP_201_CREATED)
