"""Billing endpoints (invoices and payments)."""

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed, ValidationError
from rest_framework.response import Response

from apps.billing.models import Invoice, Payment
from apps.billing.serializers.billing import InvoiceSerializer, PaymentSerializer
from apps.notifications.models import Notification
from apps.notifications.services.notifications import notify_clinic_admins
from apps.utils.commons.mixins import ClinicScopedViewSetMixin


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
        if params.get("status"):
            queryset = queryset.filter(status=params["status"])
        if params.get("patient"):
            queryset = queryset.filter(patient_id=params["patient"])
        if params.get("visit"):
            queryset = queryset.filter(visit_id=params["visit"])
        if params.get("from"):
            queryset = queryset.filter(issued_on__gte=params["from"])
        if params.get("to"):
            queryset = queryset.filter(issued_on__lte=params["to"])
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
        )
        return Response(self.get_serializer(invoice).data)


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
        if params.get("invoice"):
            queryset = queryset.filter(invoice_id=params["invoice"])
        if params.get("status"):
            queryset = queryset.filter(status=params["status"])
        if params.get("method"):
            queryset = queryset.filter(method=params["method"])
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
