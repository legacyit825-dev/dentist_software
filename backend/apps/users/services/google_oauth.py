"""Verify Google ID tokens and resolve/link local accounts."""

import logging

from django.conf import settings
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework.exceptions import (
    AuthenticationFailed,
    PermissionDenied,
    ValidationError,
)

from apps.users.models import User

logger = logging.getLogger(__name__)

GOOGLE_ISSUERS = ("accounts.google.com", "https://accounts.google.com")


def _client_ids():
    client_ids = getattr(settings, "GOOGLE_OAUTH_CLIENT_IDS", [])
    if not client_ids:
        raise ValidationError(
            {"detail": "Google sign-in is not configured."}
        )
    return client_ids


def _is_verified(value):
    return value in (True, 1, "true", "True")


def verify_google_id_token(raw_token):
    """Return normalized identity claims from a Google ID token."""
    client_ids = _client_ids()
    if not raw_token or not raw_token.strip():
        raise ValidationError({"detail": "id_token is required."})

    try:
        payload = id_token.verify_oauth2_token(
            raw_token,
            google_requests.Request(),
            clock_skew_in_seconds=10,
        )
    except (ValueError, GoogleAuthError) as exc:
        logger.info("Google ID token verification failed: %s", exc)
        raise AuthenticationFailed("Invalid Google credential.") from exc
    except Exception as exc:
        logger.warning("Google token verification unavailable: %s", exc)
        raise AuthenticationFailed(
            "Google sign-in is temporarily unavailable."
        ) from exc

    audience = payload.get("aud")
    audiences = audience if isinstance(audience, list) else [audience]
    if not any(value in client_ids for value in audiences):
        raise AuthenticationFailed("Invalid Google credential.")
    if payload.get("iss") not in GOOGLE_ISSUERS:
        raise AuthenticationFailed("Invalid Google credential.")
    if not payload.get("sub"):
        raise AuthenticationFailed("Invalid Google credential.")

    email = (payload.get("email") or "").strip().lower()
    if not email or not _is_verified(payload.get("email_verified")):
        raise AuthenticationFailed(
            "A verified Google email address is required."
        )

    return {
        "sub": payload["sub"],
        "email": email,
        "name": (payload.get("name") or "").strip(),
    }


def _find_user(identity):
    user = User.all_objects.filter(google_sub=identity["sub"]).first()
    if user is not None:
        return user
    return User.all_objects.filter(email__iexact=identity["email"]).first()


def _link_google(user, identity):
    if user.google_sub and user.google_sub != identity["sub"]:
        raise AuthenticationFailed(
            "This email is already linked to a different Google account."
        )
    if not user.google_sub:
        user.google_sub = identity["sub"]
        user.save(update_fields=["google_sub", "updated_at"])


def _ensure_active(user):
    if user.deleted_at is not None or not user.is_active:
        raise AuthenticationFailed("This account is inactive.")


def resolve_clinic_user(identity):
    """Resolve an existing clinic user, linking Google on first sign-in."""
    user = _find_user(identity)
    if user is None:
        raise PermissionDenied(
            "No clinic account exists for this Google email. "
            "Ask your clinic administrator for an invitation."
        )
    if user.is_platform_admin:
        raise PermissionDenied(
            "Use the platform Google login endpoint."
        )
    _ensure_active(user)
    if user.clinic_id is None or user.role_id is None:
        raise AuthenticationFailed(
            "This account is not a clinic staff account."
        )
    _link_google(user, identity)
    return user


def resolve_platform_user(identity):
    """Resolve an existing platform administrator, linking Google once."""
    user = _find_user(identity)
    if user is None or not user.is_platform_admin:
        raise PermissionDenied(
            "No platform administrator account exists for this Google email."
        )
    _ensure_active(user)
    _link_google(user, identity)
    return user
