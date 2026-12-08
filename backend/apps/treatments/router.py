"""URL router for the treatments app."""

from rest_framework.routers import SimpleRouter

from apps.treatments.views.treatments import FollowUpViewSet, TreatmentViewSet

router = SimpleRouter()
router.register("follow-ups", FollowUpViewSet, basename="follow-up")
router.register("", TreatmentViewSet, basename="treatment")

urls_patterns = router.urls
