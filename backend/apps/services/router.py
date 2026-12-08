"""URL router for the services app."""

from rest_framework.routers import SimpleRouter

from apps.services.views.services import ServiceViewSet

router = SimpleRouter()
router.register("", ServiceViewSet, basename="service")

urls_patterns = router.urls
