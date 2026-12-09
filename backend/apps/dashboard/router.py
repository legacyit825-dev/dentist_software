"""URL router for the dashboard app."""

from rest_framework.routers import SimpleRouter

from apps.dashboard.views.dashboard import DashboardViewSet

router = SimpleRouter()
router.register("", DashboardViewSet, basename="dashboard")

urls_patterns = router.urls
