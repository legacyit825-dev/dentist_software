"""URL router for the subscriptions app."""

from rest_framework.routers import SimpleRouter

from apps.subscriptions.views.subscriptions import (
    PlanViewSet,
    SubscriptionViewSet,
)

router = SimpleRouter()
router.register("plans", PlanViewSet, basename="plan")
router.register("", SubscriptionViewSet, basename="subscription")

urls_patterns = router.urls
