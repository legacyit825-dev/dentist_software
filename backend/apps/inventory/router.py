"""URL router for the inventory app."""

from rest_framework.routers import SimpleRouter

from apps.inventory.views.inventory import (
    InventoryCategoryViewSet,
    InventoryItemViewSet,
    StockTransactionViewSet,
)

router = SimpleRouter()
router.register("categories", InventoryCategoryViewSet, basename="category")
router.register("items", InventoryItemViewSet, basename="item")
router.register(
    "transactions",
    StockTransactionViewSet,
    basename="stock-transaction",
)

urls_patterns = router.urls
