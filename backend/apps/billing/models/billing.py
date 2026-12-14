"""Invoices, invoice items and payments."""

from decimal import Decimal

from django.db import models
from django.db.models import Sum
from django.utils import timezone

from apps.clinics.services.sequences import allocate_number
from apps.utils.models.base_model import (
    ClinicScopedModel,
    TimeStampedModel,
)
from apps.utils.xlib.slugs import unique_slugify


def _max_number(queryset, field, prefix):
    highest = 0
    for value in queryset.values_list(field, flat=True):
        try:
            highest = max(highest, int(value[len(prefix) :]))
        except (TypeError, ValueError):
            continue
    return highest


class Invoice(ClinicScopedModel):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ISSUED = "issued", "Issued"
        PARTIALLY_PAID = "partially_paid", "Partially paid"
        PAID = "paid", "Paid"
        OVERDUE = "overdue", "Overdue"
        CANCELLED = "cancelled", "Cancelled"
        REFUNDED = "refunded", "Refunded"

    slug = models.SlugField(max_length=150)
    invoice_number = models.CharField(max_length=40)
    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="invoices",
    )
    visit = models.ForeignKey(
        "records.Visit",
        on_delete=models.PROTECT,
        related_name="invoices",
        null=True,
        blank=True,
    )
    created_by = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="invoices_created",
        null=True,
        blank=True,
    )
    issued_on = models.DateField()
    due_on = models.DateField(null=True, blank=True)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    balance = models.GeneratedField(
        expression=models.F("total") - models.F("paid_amount"),
        output_field=models.DecimalField(max_digits=10, decimal_places=2),
        db_persist=True,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "invoices"
        ordering = ["-issued_on", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_invoices_clinic_slug",
            ),
            models.UniqueConstraint(
                fields=["clinic", "invoice_number"],
                name="uq_invoices_clinic_number",
            ),
        ]
        indexes = [
            models.Index(fields=["patient"], name="idx_invoices_patient"),
            models.Index(
                fields=["clinic", "status"],
                name="idx_invoices_status",
            ),
        ]

    def _next_invoice_number(self):
        prefix = "INV-"
        highest = _max_number(
            Invoice.objects.filter(
                clinic=self.clinic,
                invoice_number__startswith=prefix,
            ),
            "invoice_number",
            prefix,
        )
        value = allocate_number(self.clinic, "invoice", start=highest)
        return f"{prefix}{value:04d}"

    def save(self, *args, **kwargs):
        if not self.invoice_number:
            self.invoice_number = self._next_invoice_number()
        if not self.slug:
            unique_slugify(
                self,
                self.invoice_number,
                scope={"clinic": self.clinic},
            )
        super().save(*args, **kwargs)

    def recompute_totals(self, save=True):
        subtotal = self.items.aggregate(value=Sum("line_total"))["value"]
        self.subtotal = subtotal or Decimal("0")
        self.total = (self.subtotal - self.discount + self.tax).quantize(
            Decimal("0.01")
        )
        if save:
            self._refresh_status()
            self.save(
                update_fields=["subtotal", "total", "status", "updated_at"]
            )
        return self.total

    def recompute_paid_amount(self, save=True):
        paid = self.payments.filter(
            status=Payment.Status.COMPLETED
        ).aggregate(value=Sum("amount"))["value"]
        self.paid_amount = paid or Decimal("0")
        if self.status == self.Status.DRAFT:
            self.status = self.Status.ISSUED
        self._refresh_status()
        if save:
            self.save(
                update_fields=["paid_amount", "status", "updated_at"]
            )
        return self.paid_amount

    def _refresh_status(self):
        if self.status in (self.Status.CANCELLED, self.Status.REFUNDED):
            return
        if self.status == self.Status.DRAFT:
            return

        balance = self.total - self.paid_amount
        if balance <= 0 and self.total > 0:
            self.status = self.Status.PAID
        elif self.paid_amount > 0:
            self.status = self.Status.PARTIALLY_PAID
        elif self.status in (
            self.Status.PARTIALLY_PAID,
            self.Status.PAID,
            self.Status.OVERDUE,
        ):
            self.status = self.Status.ISSUED

        if (
            self.status in (self.Status.ISSUED, self.Status.PARTIALLY_PAID)
            and balance > 0
            and self.due_on
            and self.due_on < timezone.localdate()
        ):
            self.status = self.Status.OVERDUE

    def __str__(self):
        return f"{self.invoice_number} - {self.patient}"


class InvoiceItem(TimeStampedModel):
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.CASCADE,
        related_name="items",
    )
    treatment = models.ForeignKey(
        "treatments.Treatment",
        on_delete=models.PROTECT,
        related_name="invoice_items",
        null=True,
        blank=True,
    )
    service = models.ForeignKey(
        "services.Service",
        on_delete=models.PROTECT,
        related_name="invoice_items",
        null=True,
        blank=True,
    )
    description = models.CharField(max_length=255)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    line_total = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    class Meta:
        db_table = "invoice_items"
        ordering = ["id"]

    def save(self, *args, **kwargs):
        self.line_total = (self.unit_price * self.quantity).quantize(
            Decimal("0.01")
        )
        super().save(*args, **kwargs)
        self.invoice.recompute_totals()

    def __str__(self):
        return self.description


class Payment(ClinicScopedModel):
    class Method(models.TextChoices):
        CASH = "cash", "Cash"
        CARD = "card", "Card"
        BANK_TRANSFER = "bank_transfer", "Bank transfer"
        MOBILE_WALLET = "mobile_wallet", "Mobile wallet"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        COMPLETED = "completed", "Completed"
        REFUNDED = "refunded", "Refunded"
        VOID = "void", "Void"

    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.PROTECT,
        related_name="payments",
    )
    receipt_number = models.CharField(max_length=40)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    method = models.CharField(
        max_length=20,
        choices=Method.choices,
        default=Method.CASH,
    )
    reference = models.CharField(max_length=100, blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.COMPLETED,
    )
    paid_at = models.DateTimeField()
    received_by = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="payments_received",
        null=True,
        blank=True,
    )
    notes = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = "payments"
        ordering = ["-paid_at", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "receipt_number"],
                name="uq_payments_clinic_receipt",
            )
        ]
        indexes = [
            models.Index(fields=["invoice"], name="idx_payments_invoice"),
            models.Index(
                fields=["clinic", "paid_at"],
                name="idx_payments_date",
            ),
        ]

    def _next_receipt_number(self):
        prefix = "RCPT-"
        highest = _max_number(
            Payment.objects.filter(
                clinic=self.clinic,
                receipt_number__startswith=prefix,
            ),
            "receipt_number",
            prefix,
        )
        value = allocate_number(self.clinic, "receipt", start=highest)
        return f"{prefix}{value:04d}"

    def save(self, *args, **kwargs):
        if not self.receipt_number:
            self.receipt_number = self._next_receipt_number()
        super().save(*args, **kwargs)
        self.invoice.recompute_paid_amount()

    def __str__(self):
        return f"{self.receipt_number} - {self.amount}"
