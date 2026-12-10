"""Inventory serializers."""

from decimal import Decimal

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.inventory.models import (
    InventoryCategory,
    InventoryItem,
    StockTransaction,
)


class InventoryCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryCategory
        fields = (
            "id",
            "clinic",
            "name",
            "description",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "clinic", "created_at", "updated_at")

    def validate_name(self, value):
        clinic = self.context["request"].user.clinic
        queryset = InventoryCategory.objects.filter(clinic=clinic, name=value)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                "A category with this name already exists."
            )
        return value


class InventoryItemSerializer(serializers.ModelSerializer):
    is_low_stock = serializers.SerializerMethodField()

    class Meta:
        model = InventoryItem
        fields = (
            "id",
            "clinic",
            "slug",
            "category",
            "name",
            "sku",
            "unit",
            "quantity",
            "reorder_level",
            "unit_cost",
            "is_active",
            "is_low_stock",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "slug",
            "quantity",
            "is_low_stock",
            "created_at",
            "updated_at",
        )

    @extend_schema_field(serializers.BooleanField())
    def get_is_low_stock(self, obj):
        return obj.is_low_stock

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        instance = self.instance
        category = attrs.get("category", getattr(instance, "category", None))
        sku = attrs.get("sku", getattr(instance, "sku", None))

        if category is not None and category.clinic_id != clinic.pk:
            raise serializers.ValidationError(
                {"category": "The category does not belong to your clinic."}
            )

        if sku:
            queryset = InventoryItem.objects.filter(clinic=clinic, sku=sku)
            if instance is not None:
                queryset = queryset.exclude(pk=instance.pk)
            if queryset.exists():
                raise serializers.ValidationError(
                    {"sku": "An item with this SKU already exists."}
                )

        return attrs


class StockTransactionSerializer(serializers.ModelSerializer):
    quantity = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
    )
    unit_cost = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        required=False,
        allow_null=True,
        min_value=Decimal("0"),
    )

    class Meta:
        model = StockTransaction
        fields = (
            "id",
            "clinic",
            "item",
            "type",
            "quantity",
            "unit_cost",
            "reference",
            "notes",
            "performed_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic",
            "performed_by",
            "created_at",
            "updated_at",
        )

    def validate(self, attrs):
        clinic = self.context["request"].user.clinic
        item = attrs.get("item", getattr(self.instance, "item", None))
        transaction_type = attrs.get("type", getattr(self.instance, "type", None))
        quantity = attrs.get("quantity")

        if item is None:
            raise serializers.ValidationError({"item": "An item is required."})
        if item.clinic_id != clinic.pk:
            raise serializers.ValidationError(
                {"item": "The item does not belong to your clinic."}
            )

        if quantity is None:
            raise serializers.ValidationError(
                {"quantity": "A quantity is required."}
            )
        if quantity == 0:
            raise serializers.ValidationError(
                {"quantity": "Quantity cannot be zero."}
            )
        if (
            transaction_type in (StockTransaction.Type.IN, StockTransaction.Type.OUT)
            and quantity <= 0
        ):
            raise serializers.ValidationError(
                {"quantity": "Quantity must be greater than zero."}
            )

        delta = quantity
        if transaction_type == StockTransaction.Type.OUT:
            delta = -quantity
        if item.quantity + delta < 0:
            raise serializers.ValidationError(
                {"quantity": "This movement would make the stock negative."}
            )

        return attrs
