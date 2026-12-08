"""URL router for the patients app."""

from rest_framework.routers import SimpleRouter

from apps.patients.views.patients import PatientViewSet

router = SimpleRouter()
router.register("", PatientViewSet, basename="patient")

urls_patterns = router.urls
