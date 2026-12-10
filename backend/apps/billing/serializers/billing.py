"""Invoice, invoice item and payment serializers."""

from decimal import Decimal

from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.billing.models import Invoice, InvoiceItem, Payment


def _ensure_same_clinic(clinic, **related):
    for label, obj in related.items():
        if obj is not None and obj.clinic_id != clinic.pk:
            raise serializers.ValidationError(
                {label: f"The {label} does not belong to your clinic."}
            )


def _prepare_item(item):
    """Fill in price/description defaults from the linked service/treatment."""
    service = item.get("service")
    treatment = item.get("treatment")

    if item.get("unit_price") is None:
        if service is not None:
            item["unit_price"] = service.price
        elif treatment is not None:
            item["unit_price"] = treatment.cost
        else:
            item["unit_price"] = Decimal("0")

    if not item.get("description"):
        if service is not None:
            item["description"] = service.name
        elif treatment is not None:
            item["description"] = str(treatment.service)
        else:
            item["description"] = "Item"

    return item


class InvoiceItemSerializer(serializers.ModelSerializer):
    description = serializers.CharField(required=False, allow_blank=True)
    quantity = serializers.IntegerField(required=False, min_value=1)
    unit_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        required=False,
        min_value=Decimal("0"),
    )

    class Meta:
        model = InvoiceItem
        fields = (
            "id",
            "treatment",
            "service",
            "description",
            "quantity",
            "unit_price",
            "line_total",
        )
        read_only_fields = ("id", "line_total")


class InvoiceSerializer(serializers.ModelSerializer):
    items = InvoiceItemSerializer(many=True, required=False)
    issued_on = serializers.DateField(required=False)
    balance = serializers.SerializerMethodField()

    class Meta:
        model = Invoice
        fields = (
            "id",
            "clinic",
            "slug",
            "invoice_number",
            "patient",
            "visit",
            "created_by",
            "issued_on",
            "due_on",
            "subtotal",
            "discount",
            "tax",
            "total",
            "paid_amount",
            "balance",
            "status",
            "notes",
            "items",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "slug",
            "invoice_number",
            "created_by",
            "subtotal",
            "total",
            "paid_amount",
            "balance",
            "status",
            "created_at",
            "updated_at",
        )

    @extend_schema_field(serializers.CharField())
    def get_balance(self, obj):
        return f"{obj.total - obj.paid_amount:.2f}"

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance

        patient = attrs.get("patient", getattr(instance, "patient", None))
        visit = attrs.get("visit", getattr(instance, "visit", None))

        _ensure_same_clinic(clinic, patient=patient, visit=visit)

        if visit is not None and patient is not None and visit.patient_id != patient.pk:
            raise serializers.ValidationError(
                {"patient": "Does not match the visit's patient."}
            )

        for item in attrs.get("items", []):
            service = item.get("service")
            treatment = item.get("treatment")
            _ensure_same_clinic(clinic, service=service, treatment=treatment)

            if (
                service is not None
                and treatment is not None
                and treatment.service_id != service.pk
            ):
                raise serializers.ValidationError(
                    {"items": "The treatment does not match the selected service."}
                )
            if (
                treatment is not None
                and patient is not None
                and treatment.patient_id != patient.pk
            ):
                raise serializers.ValidationError(
                    {"items": "The treatment does not belong to the patient."}
                )

        if instance is None and not attrs.get("issued_on"):
            attrs["issued_on"] = timezone.localdate()

        return attrs

    def create(self, validated_data):
        items = validated_data.pop("items", [])
        invoice = Invoice.objects.create(**validated_data)
        for item in items:
            InvoiceItem.objects.create(invoice=invoice, **_prepare_item(dict(item)))
        invoice.recompute_totals()
        return invoice

    def update(self, instance, validated_data):
        items = validated_data.pop("items", None)
        instance = super().update(instance, validated_data)
        if items is not None:
            instance.items.all().delete()
            for item in items:
                InvoiceItem.objects.create(
                    invoice=instance,
                    **_prepare_item(dict(item)),
                )
            instance.recompute_totals()
        return instance


class PaymentSerializer(serializers.ModelSerializer):
    paid_at = serializers.DateTimeField(required=False)

    class Meta:
        model = Payment
        fields = (
            "id",
            "clinic",
            "invoice",
            "receipt_number",
            "amount",
            "method",
            "reference",
            "status",
            "paid_at",
            "received_by",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "receipt_number",
            "status",
            "received_by",
            "created_at",
            "updated_at",
        )

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance
        invoice = attrs.get("invoice", getattr(instance, "invoice", None))

        if invoice is None:
            raise serializers.ValidationError(
                {"invoice": "An invoice is required."}
            )
        if invoice.clinic_id != clinic.pk:
            raise serializers.ValidationError(
                {"invoice": "The invoice does not belong to your clinic."}
            )
        if invoice.status in (Invoice.Status.CANCELLED, Invoice.Status.REFUNDED):
            raise serializers.ValidationError(
                {"invoice": "Cannot record a payment on a closed invoice."}
            )

        if instance is None and not attrs.get("paid_at"):
            attrs["paid_at"] = timezone.now()

        return attrs
