"""Admin registrations for the billing app."""

from django.contrib import admin

from apps.billing.models import Invoice, InvoiceItem, Payment


class InvoiceItemInline(admin.TabularInline):
    model = InvoiceItem
    extra = 0
    fields = (
        "treatment",
        "service",
        "description",
        "quantity",
        "unit_price",
        "line_total",
    )
    readonly_fields = ("line_total",)


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = (
        "invoice_number",
        "patient",
        "issued_on",
        "total",
        "paid_amount",
        "status",
    )
    list_filter = ("status",)
    search_fields = (
        "invoice_number",
        "patient__first_name",
        "patient__last_name",
    )
    autocomplete_fields = ("patient", "visit", "created_by", "clinic")
    readonly_fields = ("subtotal", "total", "balance")
    inlines = (InvoiceItemInline,)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "receipt_number",
        "invoice",
        "amount",
        "method",
        "status",
        "paid_at",
    )
    list_filter = ("status", "method")
    search_fields = ("receipt_number", "invoice__invoice_number")
    autocomplete_fields = ("invoice", "received_by", "clinic")
