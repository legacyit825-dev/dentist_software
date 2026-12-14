"""Helpers for issuing JWT pairs from non-password flows."""

from django.utils import timezone
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.serializers.auth import UserSerializer


def issue_token_pair(user):
    refresh = RefreshToken.for_user(user)
    user.last_login = timezone.now()
    user.save(update_fields=["last_login"])
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserSerializer(user).data,
    }
