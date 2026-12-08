"""URL router for the notifications app."""

from rest_framework.routers import SimpleRouter

from apps.notifications.views.notifications import NotificationViewSet

router = SimpleRouter()
router.register("", NotificationViewSet, basename="notification")

urls_patterns = router.urls
