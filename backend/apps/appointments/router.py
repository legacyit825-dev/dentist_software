"""URL router for the appointments app."""

from rest_framework.routers import SimpleRouter

from apps.appointments.views.appointments import (
    AppointmentViewSet,
    QueueEntryViewSet,
)

router = SimpleRouter()
router.register("queue", QueueEntryViewSet, basename="queue-entry")
router.register("", AppointmentViewSet, basename="appointment")

urls_patterns = router.urls
