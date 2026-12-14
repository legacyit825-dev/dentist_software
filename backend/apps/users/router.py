"""URL router for the users app."""

from rest_framework.routers import SimpleRouter

from apps.users.views.invitations import InvitationViewSet
from apps.users.views.staff import RoleViewSet, StaffViewSet

router = SimpleRouter()
router.register("staff", StaffViewSet, basename="staff")
router.register("invitations", InvitationViewSet, basename="invitation")
router.register("roles", RoleViewSet, basename="role")

urls_patterns = router.urls
