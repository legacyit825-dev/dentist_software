"""Billing endpoints (invoices and payments)."""

from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed, ValidationError
from rest_framework.response import Response

from apps.billing.models import Invoice, Payment
from apps.billing.serializers.billing import InvoiceSerializer, PaymentSerializer
from apps.notifications.models import Notification
from apps.notifications.services.notifications import notify_clinic_admins
from apps.utils.commons.mixins import ClinicScopedViewSetMixin
from apps.utils.commons.query import (
    parse_choice,
    parse_date_param,
    parse_int,
)

INVOICE_LIST_PARAMS = [
    OpenApiParameter(
        "status",
        str,
        enum=Invoice.Status.values,
        required=False,
    ),
    OpenApiParameter("patient", OpenApiTypes.INT, required=False),
    OpenApiParameter("visit", OpenApiTypes.INT, required=False),
    OpenApiParameter("from", OpenApiTypes.DATE, required=False),
    OpenApiParameter("to", OpenApiTypes.DATE, required=False),
]
PAYMENT_LIST_PARAMS = [
    OpenApiParameter("invoice", OpenApiTypes.INT, required=False),
    OpenApiParameter(
        "status",
        str,
        enum=Payment.Status.values,
        required=False,
    ),
    OpenApiParameter(
        "method",
        str,
        enum=Payment.Method.values,
        required=False,
    ),
]


@extend_schema_view(
    list=extend_schema(parameters=INVOICE_LIST_PARAMS)
)
@extend_schema(tags=["Billing"])
class InvoiceViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "billing"
    queryset = Invoice.objects.select_related(
        "patient",
        "visit",
        "created_by",
    ).prefetch_related("items")
    serializer_class = InvoiceSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = [
        "invoice_number",
        "patient__first_name",
        "patient__last_name",
        "patient__patient_code",
    ]
    ordering_fields = ["issued_on", "due_on", "total", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        status = parse_choice(params, "status", Invoice.Status.values)
        patient = parse_int(params, "patient")
        visit = parse_int(params, "visit")
        date_from = parse_date_param(params, "from")
        date_to = parse_date_param(params, "to")

        if status:
            queryset = queryset.filter(status=status)
        if patient is not None:
            queryset = queryset.filter(patient_id=patient)
        if visit is not None:
            queryset = queryset.filter(visit_id=visit)
        if date_from:
            queryset = queryset.filter(issued_on__gte=date_from)
        if date_to:
            queryset = queryset.filter(issued_on__lte=date_to)
        return queryset

    def perform_create(self, serializer):
        serializer.save(
            clinic=self.get_clinic(),
            created_by=self.request.user,
        )

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed(
            "DELETE",
            detail="Invoices cannot be deleted; cancel them instead.",
        )

    @extend_schema(
        tags=["Billing"],
        request=None,
        responses=InvoiceSerializer,
    )
    @action(detail=True, methods=["post"], url_path="issue")
    def issue(self, request, pk=None):
        invoice = self.get_object()
        if invoice.status != Invoice.Status.DRAFT:
            raise ValidationError(
                {"status": "Only draft invoices can be issued."}
            )

        update_fields = ["status", "updated_at"]
        invoice.status = Invoice.Status.ISSUED
        if not invoice.issued_on:
            invoice.issued_on = timezone.localdate()
            update_fields.append("issued_on")
        invoice.save(update_fields=update_fields)
        notify_clinic_admins(
            invoice.clinic,
            title=f"Invoice issued: {invoice.invoice_number}",
            message=f"{invoice.patient} · total {invoice.total}",
            type=Notification.Type.SYSTEM,
            send_email=True,
        )
        return Response(self.get_serializer(invoice).data)

    @extend_schema(
        tags=["Billing"],
        request=None,
        responses=InvoiceSerializer,
    )
    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel(self, request, pk=None):
        invoice = self.get_object()
        if invoice.status in (
            Invoice.Status.CANCELLED,
            Invoice.Status.REFUNDED,
        ):
            raise ValidationError({"status": "Invoice is already closed."})
        if invoice.paid_amount > 0:
            raise ValidationError(
                {"detail": "Cannot cancel an invoice with payments."}
            )

        invoice.status = Invoice.Status.CANCELLED
        invoice.save(update_fields=["status", "updated_at"])
        notify_clinic_admins(
            invoice.clinic,
            title=f"Invoice cancelled: {invoice.invoice_number}",
            message=f"{invoice.patient} · total {invoice.total}",
            type=Notification.Type.SYSTEM,
            send_email=True,
        )
        return Response(self.get_serializer(invoice).data)


@extend_schema_view(
    list=extend_schema(parameters=PAYMENT_LIST_PARAMS)
)
@extend_schema(tags=["Billing"])
class PaymentViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "billing"
    queryset = Payment.objects.select_related(
        "invoice",
        "invoice__patient",
        "received_by",
    )
    serializer_class = PaymentSerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["paid_at", "amount", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        invoice = parse_int(params, "invoice")
        status = parse_choice(params, "status", Payment.Status.values)
        method = parse_choice(params, "method", Payment.Method.values)

        if invoice is not None:
            queryset = queryset.filter(invoice_id=invoice)
        if status:
            queryset = queryset.filter(status=status)
        if method:
            queryset = queryset.filter(method=method)
        return queryset

    def perform_create(self, serializer):
        payment = serializer.save(
            clinic=self.get_clinic(),
            received_by=self.request.user,
        )
        notify_clinic_admins(
            payment.clinic,
            title=f"Payment received: {payment.receipt_number}",
            message=(
                f"{payment.amount} via {payment.get_method_display()} "
                f"for {payment.invoice.invoice_number}"
            ),
            type=Notification.Type.PAYMENT,
            send_email=True,
        )

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed(
            "DELETE",
            detail="Payments cannot be deleted; void or refund them instead.",
        )

    def _close(self, new_status):
        payment = self.get_object()
        if payment.status != Payment.Status.COMPLETED:
            raise ValidationError(
                {"status": "Only completed payments can be changed."}
            )
        payment.status = new_status
        payment.save(update_fields=["status", "updated_at"])
        notify_clinic_admins(
            payment.clinic,
            title=(
                f"Payment {payment.get_status_display().lower()}: "
                f"{payment.receipt_number}"
            ),
            message=(
                f"{payment.amount} for "
                f"{payment.invoice.invoice_number}"
            ),
            type=Notification.Type.PAYMENT,
            send_email=True,
        )
        return Response(self.get_serializer(payment).data)

    @extend_schema(
        tags=["Billing"],
        request=None,
        responses=PaymentSerializer,
    )
    @action(detail=True, methods=["post"], url_path="void")
    def void(self, request, pk=None):
        return self._close(Payment.Status.VOID)

    @extend_schema(
        tags=["Billing"],
        request=None,
        responses=PaymentSerializer,
    )
    @action(detail=True, methods=["post"], url_path="refund")
    def refund(self, request, pk=None):
        return self._close(Payment.Status.REFUNDED)
