"""URL router for the billing app."""

from rest_framework.routers import SimpleRouter

from apps.billing.views.billing import InvoiceViewSet, PaymentViewSet

router = SimpleRouter()
router.register("payments", PaymentViewSet, basename="payment")
router.register("", InvoiceViewSet, basename="invoice")

urls_patterns = router.urls
