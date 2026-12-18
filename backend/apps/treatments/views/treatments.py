"""Treatment and follow-up endpoints."""

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
    inline_serializer,
)
from rest_framework import filters, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.appointments.models import Appointment
from apps.treatments.models import FollowUp, Treatment
from apps.treatments.serializers.treatments import (
    FollowUpSerializer,
    TreatmentSerializer,
)
from apps.utils.commons.mixins import ClinicScopedViewSetMixin
from apps.utils.commons.query import parse_choice, parse_int

TREATMENT_LIST_PARAMS = [
    OpenApiParameter(
        "status",
        str,
        enum=Treatment.Status.values,
        required=False,
    ),
    OpenApiParameter("patient", OpenApiTypes.INT, required=False),
    OpenApiParameter("dentist", OpenApiTypes.INT, required=False),
]
FOLLOW_UP_LIST_PARAMS = [
    OpenApiParameter(
        "status",
        str,
        enum=FollowUp.Status.values,
        required=False,
    ),
]

FollowUpTransitionRequest = inline_serializer(
    name="FollowUpTransitionRequest",
    fields={
        "status": serializers.ChoiceField(choices=FollowUp.Status.values),
        "appointment": serializers.IntegerField(required=False),
    },
)


@extend_schema_view(
    list=extend_schema(parameters=TREATMENT_LIST_PARAMS)
)
@extend_schema(tags=["Treatments"])
class TreatmentViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "treatments"
    queryset = Treatment.objects.select_related(
        "patient",
        "dentist",
        "service",
        "visit",
    )
    serializer_class = TreatmentSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = [
        "patient__first_name",
        "patient__last_name",
        "service__name",
    ]
    ordering_fields = ["planned_on", "completed_on", "created_at", "id"]
    ordering = ["-planned_on", "-created_at", "-id"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        status = parse_choice(params, "status", Treatment.Status.values)
        patient = parse_int(params, "patient")
        dentist = parse_int(params, "dentist")

        if status:
            queryset = queryset.filter(status=status)
        if patient is not None:
            queryset = queryset.filter(patient_id=patient)
        if dentist is not None:
            queryset = queryset.filter(dentist_id=dentist)
        return queryset


@extend_schema_view(
    list=extend_schema(parameters=FOLLOW_UP_LIST_PARAMS)
)
@extend_schema(tags=["Treatments"])
class FollowUpViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "treatments"
    queryset = FollowUp.objects.select_related(
        "patient",
        "visit",
        "appointment",
        "suggested_by",
    )
    serializer_class = FollowUpSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        status = parse_choice(
            self.request.query_params,
            "status",
            FollowUp.Status.values,
        )
        if status:
            queryset = queryset.filter(status=status)
        return queryset

    def perform_create(self, serializer):
        serializer.save(
            clinic=self.get_clinic(),
            suggested_by=self.request.user,
        )

    @extend_schema(
        tags=["Treatments"],
        request=FollowUpTransitionRequest,
        responses=FollowUpSerializer,
    )
    @action(detail=True, methods=["post"], url_path="transition")
    def transition(self, request, pk=None):
        follow_up = self.get_object()
        new_status = request.data.get("status")

        if new_status not in FollowUp.Status.values:
            raise ValidationError({"status": "Invalid status."})
        if not follow_up.can_transition_to(new_status):
            raise ValidationError(
                {
                    "status": (
                        f"Cannot move a follow-up from {follow_up.status} "
                        f"to {new_status}."
                    )
                }
            )

        update_fields = ["status", "updated_at"]
        appointment_id = request.data.get("appointment")
        if appointment_id:
            try:
                appointment = Appointment.objects.get(
                    pk=appointment_id,
                    clinic=self.get_clinic(),
                )
            except Appointment.DoesNotExist:
                raise ValidationError(
                    {"appointment": "Appointment not found in your clinic."}
                )
            if appointment.patient_id != follow_up.patient_id:
                raise ValidationError(
                    {"appointment": "Does not match the follow-up's patient."}
                )
            follow_up.appointment = appointment
            update_fields.append("appointment")

        if (
            new_status == FollowUp.Status.BOOKED
            and follow_up.appointment_id is None
        ):
            raise ValidationError(
                {"appointment": "Booking a follow-up requires an appointment."}
            )

        follow_up.status = new_status
        follow_up.save(update_fields=update_fields)
        return Response(self.get_serializer(follow_up).data)
