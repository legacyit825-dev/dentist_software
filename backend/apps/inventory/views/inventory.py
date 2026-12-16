"""Inventory endpoints."""

from django.db import models
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import filters, mixins, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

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
from apps.notifications.services.notifications import notify_low_stock
from apps.utils.commons.mixins import ClinicScopedViewSetMixin, PlanFeatureMixin
from apps.utils.commons.query import (
    parse_bool,
    parse_choice,
    parse_date_param,
    parse_int,
)

ITEM_LIST_PARAMS = [
    OpenApiParameter("category", OpenApiTypes.INT, required=False),
    OpenApiParameter("is_active", OpenApiTypes.BOOL, required=False),
    OpenApiParameter(
        "low_stock",
        OpenApiTypes.BOOL,
        required=False,
        description="Only items at or below reorder level.",
    ),
]
TRANSACTION_LIST_PARAMS = [
    OpenApiParameter("item", OpenApiTypes.INT, required=False),
    OpenApiParameter(
        "type",
        str,
        enum=StockTransaction.Type.values,
        required=False,
    ),
    OpenApiParameter("from", OpenApiTypes.DATE, required=False),
    OpenApiParameter("to", OpenApiTypes.DATE, required=False),
]


@extend_schema(tags=["Inventory"])
class InventoryCategoryViewSet(
    PlanFeatureMixin,
    ClinicScopedViewSetMixin,
    viewsets.ModelViewSet,
):
    module = "inventory"
    plan_feature = "inventory_enabled"
    queryset = InventoryCategory.objects.all()
    serializer_class = InventoryCategorySerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]


@extend_schema_view(list=extend_schema(parameters=ITEM_LIST_PARAMS))
@extend_schema(tags=["Inventory"])
class InventoryItemViewSet(
    PlanFeatureMixin,
    ClinicScopedViewSetMixin,
    viewsets.ModelViewSet,
):
    module = "inventory"
    plan_feature = "inventory_enabled"
    permission_map = {"low_stock": "inventory-view"}
    queryset = InventoryItem.objects.select_related("category")
    serializer_class = InventoryItemSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "sku"]
    ordering_fields = ["name", "quantity", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        category = parse_int(params, "category")
        is_active = parse_bool(params, "is_active")
        low_stock = parse_bool(params, "low_stock")

        if category is not None:
            queryset = queryset.filter(category_id=category)
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)
        if low_stock:
            queryset = queryset.filter(quantity__lte=models.F("reorder_level"))
        return queryset

    @extend_schema(
        tags=["Inventory"],
        responses=InventoryItemSerializer(many=True),
    )
    @action(detail=False, methods=["get"], url_path="low-stock")
    def low_stock(self, request):
        queryset = self.filter_queryset(
            self.get_queryset().filter(
                is_active=True,
                quantity__lte=models.F("reorder_level"),
            )
        )
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


@extend_schema_view(
    list=extend_schema(parameters=TRANSACTION_LIST_PARAMS)
)
@extend_schema(tags=["Inventory"])
class StockTransactionViewSet(
    PlanFeatureMixin,
    ClinicScopedViewSetMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    module = "inventory"
    plan_feature = "inventory_enabled"
    queryset = StockTransaction.objects.select_related(
        "item",
        "performed_by",
    )
    serializer_class = StockTransactionSerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["created_at", "quantity"]

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params

        item = parse_int(params, "item")
        type_ = parse_choice(params, "type", StockTransaction.Type.values)
        date_from = parse_date_param(params, "from")
        date_to = parse_date_param(params, "to")

        if item is not None:
            queryset = queryset.filter(item_id=item)
        if type_:
            queryset = queryset.filter(type=type_)
        if date_from:
            queryset = queryset.filter(created_at__date__gte=date_from)
        if date_to:
            queryset = queryset.filter(created_at__date__lte=date_to)
        return queryset

    def perform_create(self, serializer):
        item = serializer.validated_data["item"]
        quantity_before = item.quantity

        serializer.save(
            clinic=self.get_clinic(),
            performed_by=self.request.user,
        )

        item.refresh_from_db()
        if (
            item.is_active
            and quantity_before > item.reorder_level
            and item.quantity <= item.reorder_level
        ):
            notify_low_stock(item, send_email=True)
