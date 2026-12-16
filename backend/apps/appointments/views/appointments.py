"""Appointment and queue endpoints."""

from django.utils import timezone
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

from apps.appointments.models import Appointment, QueueEntry
from apps.appointments.serializers.appointments import (
    AppointmentSerializer,
    QueueEntrySerializer,
)
from apps.notifications.models import Notification
from apps.notifications.services.notifications import notify_clinic_admins
from apps.utils.commons.mixins import ClinicScopedViewSetMixin
from apps.utils.commons.query import (
    parse_choice,
    parse_date_param,
    parse_int,
)

APPOINTMENT_LIST_PARAMS = [
    OpenApiParameter(
        "status",
        str,
        enum=Appointment.Status.values,
        required=False,
    ),
    OpenApiParameter(
        "dentist",
        OpenApiTypes.INT,
        required=False,
        description="Dentist user id.",
    ),
    OpenApiParameter(
        "patient",
        OpenApiTypes.INT,
        required=False,
        description="Patient id.",
    ),
    OpenApiParameter(
        "date",
        OpenApiTypes.DATE,
        required=False,
        description="Exact day (YYYY-MM-DD).",
    ),
]

AppointmentTransitionRequest = inline_serializer(
    name="AppointmentTransitionRequest",
    fields={
        "status": serializers.ChoiceField(choices=Appointment.Status.values),
        "cancel_reason": serializers.CharField(required=False, allow_blank=True),
    },
)


@extend_schema_view(
    list=extend_schema(parameters=APPOINTMENT_LIST_PARAMS)
)
@extend_schema(tags=["Appointments"])
class AppointmentViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "appointments"
    queryset = Appointment.objects.select_related("patient", "dentist", "service")
    serializer_class = AppointmentSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = [
        "patient__first_name",
        "patient__last_name",
        "patient__patient_code",
        "reason",
    ]
    ordering_fields = ["starts_at", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        status = parse_choice(params, "status", Appointment.Status.values)
        dentist = parse_int(params, "dentist")
        patient = parse_int(params, "patient")
        date = parse_date_param(params, "date")

        if status:
            queryset = queryset.filter(status=status)
        if dentist is not None:
            queryset = queryset.filter(dentist_id=dentist)
        if patient is not None:
            queryset = queryset.filter(patient_id=patient)
        if date:
            queryset = queryset.filter(starts_at__date=date)
        return queryset

    def perform_create(self, serializer):
        appointment = serializer.save(
            clinic=self.get_clinic(),
            booked_by=self.request.user,
        )
        self._notify(
            appointment,
            f"New appointment: {appointment.patient.first_name}",
            (
                f"{appointment.dentist.name} at "
                f"{appointment.starts_at:%b %d, %Y %H:%M}"
            ),
        )

    def perform_update(self, serializer):
        instance = serializer.instance
        previous_start = instance.starts_at
        previous_dentist_id = instance.dentist_id

        appointment = serializer.save()

        if (
            appointment.starts_at != previous_start
            or appointment.dentist_id != previous_dentist_id
        ):
            self._notify(
                appointment,
                f"Appointment rescheduled: {appointment.patient.first_name}",
                (
                    f"{appointment.dentist.name} at "
                    f"{appointment.starts_at:%b %d, %Y %H:%M}"
                ),
            )

    def _notify(self, appointment, title, message):
        notify_clinic_admins(
            appointment.clinic,
            title=title,
            message=message,
            type=Notification.Type.APPOINTMENT,
            extra_users=[appointment.dentist],
            send_email=True,
        )

    @extend_schema(
        tags=["Appointments"],
        request=AppointmentTransitionRequest,
        responses=AppointmentSerializer,
    )
    @action(detail=True, methods=["post"], url_path="transition")
    def transition(self, request, pk=None):
        appointment = self.get_object()
        new_status = request.data.get("status")

        if new_status not in Appointment.Status.values:
            raise ValidationError({"status": "Invalid status."})
        if not appointment.can_transition_to(new_status):
            raise ValidationError(
                {
                    "status": (
                        f"Cannot move an appointment from {appointment.status} "
                        f"to {new_status}."
                    )
                }
            )

        appointment.transition_to(
            new_status,
            request.data.get("cancel_reason", ""),
        )
        message = (
            f"{appointment.dentist.name} · "
            f"{appointment.starts_at:%b %d, %Y %H:%M}"
        )
        if new_status == Appointment.Status.CANCELLED:
            reason = request.data.get("cancel_reason", "")
            if reason:
                message += f" · {reason}"
        self._notify(
            appointment,
            (
                f"Appointment {appointment.get_status_display().lower()}: "
                f"{appointment.patient.first_name}"
            ),
            message,
        )
        return Response(self.get_serializer(appointment).data)


QUEUE_LIST_PARAMS = [
    OpenApiParameter(
        "date",
        OpenApiTypes.DATE,
        required=False,
        description="Queue day (YYYY-MM-DD). Defaults to today on create.",
    ),
]


@extend_schema_view(list=extend_schema(parameters=QUEUE_LIST_PARAMS))
@extend_schema(tags=["Appointments"])
class QueueEntryViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "appointments"
    queryset = QueueEntry.objects.select_related("patient", "appointment")
    serializer_class = QueueEntrySerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["queue_number", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        date = parse_date_param(self.request.query_params, "date")
        if date:
            queryset = queryset.filter(queue_date=date)
        return queryset

    def perform_create(self, serializer):
        queue_date = serializer.validated_data.get("queue_date") or timezone.localdate()
        serializer.save(clinic=self.get_clinic(), queue_date=queue_date)

    def _set_status(self, entry, new_status, **extra):
        entry.status = new_status
        for field, value in extra.items():
            setattr(entry, field, value)
        entry.save(update_fields=["status", *extra.keys(), "updated_at"])
        return Response(self.get_serializer(entry).data)

    @extend_schema(
        tags=["Appointments"],
        request=None,
        responses=QueueEntrySerializer,
    )
    @action(detail=True, methods=["post"], url_path="check-in")
    def check_in(self, request, pk=None):
        entry = self.get_object()
        return self._set_status(
            entry,
            QueueEntry.Status.WAITING,
            checked_in_at=timezone.now(),
        )

    @extend_schema(
        tags=["Appointments"],
        request=None,
        responses=QueueEntrySerializer,
    )
    @action(detail=True, methods=["post"], url_path="call")
    def call(self, request, pk=None):
        entry = self.get_object()
        return self._set_status(
            entry,
            QueueEntry.Status.IN_PROGRESS,
            called_at=timezone.now(),
        )

    @extend_schema(
        tags=["Appointments"],
        request=None,
        responses=QueueEntrySerializer,
    )
    @action(detail=True, methods=["post"], url_path="complete")
    def complete(self, request, pk=None):
        entry = self.get_object()
        return self._set_status(entry, QueueEntry.Status.DONE)

    @extend_schema(
        tags=["Appointments"],
        request=None,
        responses=QueueEntrySerializer,
    )
    @action(detail=True, methods=["post"], url_path="leave")
    def leave(self, request, pk=None):
        entry = self.get_object()
        return self._set_status(entry, QueueEntry.Status.LEFT)
