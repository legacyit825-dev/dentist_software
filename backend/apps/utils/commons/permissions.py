"""Permission classes."""

from rest_framework.permissions import BasePermission


class ModulePermission(BasePermission):
    """Enforce the role permission mapped to the viewset's module/action."""

    message = "You do not have permission to perform this action."

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if user.is_superuser:
            return True

        resolver = getattr(view, "get_required_permission_slug", None)
        if resolver is None:
            return True

        slug = resolver()
        if not slug:
            return True

        checker = getattr(user, "has_clinic_permission", None)
        if checker is None:
            return False
        return checker(slug)
