"""Platform administrator API: plans, tenants, subscriptions and records."""

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.appointments.models import Appointment, QueueEntry
from apps.appointments.serializers.appointments import (
    AppointmentSerializer,
    QueueEntrySerializer,
)
from apps.billing.models import Invoice, Payment
from apps.billing.serializers.billing import InvoiceSerializer, PaymentSerializer
from apps.clinics.models import Clinic
from apps.inventory.models import (
    InventoryCategory,
    InventoryItem,
    StockTransaction,
)
from apps.inventory.serializers.inventory import (
    InventoryCategorySerializer,
    InventoryItemSerializer,
    StockTransactionSerializer,
)
from apps.notifications.models import Notification
from apps.notifications.serializers.notifications import NotificationSerializer
from apps.patients.models import Patient
from apps.patients.serializers.patients import PatientSerializer
from apps.platform_admin.models import AuditLog
from apps.platform_admin.permissions import IsPlatformAdmin
from apps.platform_admin.serializers import (
    AuditLogSerializer,
    PlatformClinicSerializer,
    PlatformPlanSerializer,
    PlatformSubscriptionSerializer,
    PlatformUserSerializer,
)
from apps.records.models import Prescription, ToothRecord, Visit
from apps.records.serializers.records import (
    PrescriptionSerializer,
    ToothRecordSerializer,
    VisitSerializer,
)
from apps.services.models import Service
from apps.services.serializers.services import ServiceSerializer
from apps.subscriptions.models import Plan, Subscription
from apps.treatments.models import FollowUp, Treatment
from apps.treatments.serializers.treatments import (
    FollowUpSerializer,
    TreatmentSerializer,
)
from apps.users.models import User
from apps.users.serializers.auth import UserSerializer


def _log(request, action_name, target, metadata=None):
    AuditLog.objects.create(
        actor=request.user,
        action=action_name,
        target_type=target.__class__.__name__,
        target_id=str(target.pk),
        clinic=getattr(target, "clinic", None),
        metadata=metadata or {},
        ip_address=request.META.get("REMOTE_ADDR"),
    )


class PlatformMeView(APIView):
    permission_classes = [IsPlatformAdmin]

    @extend_schema(tags=["Platform Auth"], responses=UserSerializer)
    def get(self, request):
        return Response(UserSerializer(request.user).data)


@extend_schema(tags=["Platform"])
class PlatformPlanViewSet(viewsets.ModelViewSet):
    permission_classes = [IsPlatformAdmin]
    queryset = Plan.objects.all().order_by("price_monthly", "id")
    serializer_class = PlatformPlanSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "slug"]
    ordering_fields = ["name", "price_monthly", "created_at"]

    def perform_create(self, serializer):
        plan = serializer.save()
        _log(self.request, "plan.create", plan)

    def perform_update(self, serializer):
        plan = serializer.save()
        _log(self.request, "plan.update", plan)

    def destroy(self, request, *args, **kwargs):
        plan = self.get_object()
        if Subscription.objects.filter(plan=plan).exists():
            plan.is_active = False
            plan.save(update_fields=["is_active", "updated_at"])
            _log(request, "plan.deactivate", plan)
            return Response(status=status.HTTP_204_NO_CONTENT)
        _log(request, "plan.delete", plan)
        plan.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Platform"])
class PlatformClinicViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsPlatformAdmin]
    queryset = Clinic.all_objects.all()
    serializer_class = PlatformClinicSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "slug", "email", "phone"]
    ordering_fields = ["name", "created_at"]

    def get_queryset(self):
        return Clinic.all_objects.order_by("-created_at")

    @extend_schema(tags=["Platform"], request=None)
    @action(detail=True, methods=["post"], url_path="activate")
    def activate(self, request, pk=None):
        clinic = self.get_object()
        clinic.is_active = True
        clinic.deleted_at = None
        clinic.save(update_fields=["is_active", "deleted_at", "updated_at"])
        _log(request, "clinic.activate", clinic)
        return Response(self.get_serializer(clinic).data)

    @extend_schema(tags=["Platform"], request=None)
    @action(detail=True, methods=["post"], url_path="deactivate")
    def deactivate(self, request, pk=None):
        clinic = self.get_object()
        clinic.is_active = False
        clinic.save(update_fields=["is_active", "updated_at"])
        _log(request, "clinic.deactivate", clinic)
        return Response(self.get_serializer(clinic).data)


@extend_schema(tags=["Platform"])
class PlatformSubscriptionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsPlatformAdmin]
    queryset = Subscription.objects.select_related("clinic", "plan")
    serializer_class = PlatformSubscriptionSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["clinic__name", "plan__name"]
    ordering_fields = ["starts_on", "ends_on", "created_at"]

    def perform_create(self, serializer):
        subscription = serializer.save()
        _log(self.request, "subscription.create", subscription)

    def perform_update(self, serializer):
        subscription = serializer.save()
        _log(self.request, "subscription.update", subscription)

    def destroy(self, request, *args, **kwargs):
        subscription = self.get_object()
        subscription.status = Subscription.Status.CANCELLED
        subscription.ends_on = timezone.localdate()
        subscription.save(
            update_fields=["status", "ends_on", "updated_at"]
        )
        _log(request, "subscription.cancel", subscription)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Platform"])
class PlatformUserViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsPlatformAdmin]
    queryset = User.objects.select_related("clinic", "role")
    serializer_class = PlatformUserSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "email", "phone", "clinic__name"]
    ordering_fields = ["name", "email", "created_at"]


class PlatformRecordViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsPlatformAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]


class PlatformPatientViewSet(PlatformRecordViewSet):
    queryset = Patient.objects.select_related("clinic")
    serializer_class = PatientSerializer
    search_fields = ["first_name", "last_name", "patient_code", "phone", "email"]
    ordering_fields = ["first_name", "created_at"]


class PlatformAppointmentViewSet(PlatformRecordViewSet):
    queryset = Appointment.objects.select_related(
        "clinic",
        "patient",
        "dentist",
        "service",
    )
    serializer_class = AppointmentSerializer
    search_fields = ["patient__first_name", "patient__last_name", "clinic__name"]
    ordering_fields = ["starts_at", "created_at"]


class PlatformQueueEntryViewSet(PlatformRecordViewSet):
    queryset = QueueEntry.objects.select_related("clinic", "patient")
    serializer_class = QueueEntrySerializer
    ordering_fields = ["queue_date", "queue_number"]


class PlatformVisitViewSet(PlatformRecordViewSet):
    queryset = Visit.objects.select_related(
        "clinic",
        "patient",
        "dentist",
        "appointment",
    )
    serializer_class = VisitSerializer
    search_fields = ["patient__first_name", "patient__last_name", "diagnosis"]
    ordering_fields = ["visit_date", "created_at"]


class PlatformToothRecordViewSet(PlatformRecordViewSet):
    queryset = ToothRecord.objects.select_related("clinic", "patient", "visit")
    serializer_class = ToothRecordSerializer
    ordering_fields = ["created_at"]


class PlatformPrescriptionViewSet(PlatformRecordViewSet):
    queryset = Prescription.objects.select_related(
        "clinic",
        "patient",
        "dentist",
        "visit",
    ).prefetch_related("items")
    serializer_class = PrescriptionSerializer
    search_fields = ["patient__first_name", "patient__last_name"]
    ordering_fields = ["issued_on", "created_at"]


class PlatformTreatmentViewSet(PlatformRecordViewSet):
    queryset = Treatment.objects.select_related(
        "clinic",
        "patient",
        "dentist",
        "service",
    )
    serializer_class = TreatmentSerializer
    search_fields = ["patient__first_name", "patient__last_name", "service__name"]
    ordering_fields = ["planned_on", "created_at"]


class PlatformFollowUpViewSet(PlatformRecordViewSet):
    queryset = FollowUp.objects.select_related(
        "clinic",
        "visit",
        "patient",
        "suggested_by",
    )
    serializer_class = FollowUpSerializer
    ordering_fields = ["suggested_date", "created_at"]


class PlatformInvoiceViewSet(PlatformRecordViewSet):
    queryset = Invoice.objects.select_related(
        "clinic",
        "patient",
    ).prefetch_related("items")
    serializer_class = InvoiceSerializer
    search_fields = ["invoice_number", "patient__first_name", "patient__last_name"]
    ordering_fields = ["issued_on", "created_at"]


class PlatformPaymentViewSet(PlatformRecordViewSet):
    queryset = Payment.objects.select_related("clinic", "invoice")
    serializer_class = PaymentSerializer
    search_fields = ["receipt_number", "invoice__invoice_number"]
    ordering_fields = ["paid_at", "created_at"]


class PlatformServiceViewSet(PlatformRecordViewSet):
    queryset = Service.objects.select_related("clinic")
    serializer_class = ServiceSerializer
    search_fields = ["name", "slug"]
    ordering_fields = ["name", "created_at"]


class PlatformInventoryCategoryViewSet(PlatformRecordViewSet):
    queryset = InventoryCategory.objects.select_related("clinic")
    serializer_class = InventoryCategorySerializer
    search_fields = ["name"]
    ordering_fields = ["name", "created_at"]


class PlatformInventoryItemViewSet(PlatformRecordViewSet):
    queryset = InventoryItem.objects.select_related("clinic", "category")
    serializer_class = InventoryItemSerializer
    search_fields = ["name", "sku"]
    ordering_fields = ["name", "quantity", "created_at"]


class PlatformStockTransactionViewSet(PlatformRecordViewSet):
    queryset = StockTransaction.objects.select_related("clinic", "item")
    serializer_class = StockTransactionSerializer
    ordering_fields = ["created_at"]


class PlatformNotificationViewSet(PlatformRecordViewSet):
    queryset = Notification.objects.select_related("clinic", "user")
    serializer_class = NotificationSerializer
    search_fields = ["title", "user__email"]
    ordering_fields = ["created_at"]


@extend_schema(tags=["Platform"])
class PlatformAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsPlatformAdmin]
    queryset = AuditLog.objects.select_related("actor", "clinic")
    serializer_class = AuditLogSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["action", "target_type", "target_id", "actor__email"]
    ordering_fields = ["created_at"]
