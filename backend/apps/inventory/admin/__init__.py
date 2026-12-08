"""Admin registrations for the inventory app."""

from django.contrib import admin

from apps.inventory.models import (
    InventoryCategory,
    InventoryItem,
    StockTransaction,
)


@admin.register(InventoryCategory)
class InventoryCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "clinic")
    search_fields = ("name",)
    autocomplete_fields = ("clinic",)


@admin.register(InventoryItem)
class InventoryItemAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "sku",
        "category",
        "quantity",
        "reorder_level",
        "is_active",
    )
    list_filter = ("is_active", "category")
    search_fields = ("name", "sku")
    autocomplete_fields = ("category", "clinic")
    readonly_fields = ("quantity", "slug")


@admin.register(StockTransaction)
class StockTransactionAdmin(admin.ModelAdmin):
    list_display = (
        "item",
        "type",
        "quantity",
        "unit_cost",
        "performed_by",
        "created_at",
    )
    list_filter = ("type",)
    search_fields = ("item__name", "reference")
    autocomplete_fields = ("item", "performed_by", "clinic")
    readonly_fields = ("created_at", "updated_at")

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
