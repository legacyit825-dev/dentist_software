"""URL router for the records app."""

from rest_framework.routers import SimpleRouter

from apps.records.views.records import (
    PrescriptionViewSet,
    ToothRecordViewSet,
    VisitViewSet,
)

router = SimpleRouter()
router.register("visits", VisitViewSet, basename="visit")
router.register("tooth-records", ToothRecordViewSet, basename="tooth-record")
router.register("prescriptions", PrescriptionViewSet, basename="prescription")

urls_patterns = router.urls
