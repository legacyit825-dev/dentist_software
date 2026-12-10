"""Uniform API error envelope for every non-2xx response."""

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import exceptions
from rest_framework.views import exception_handler


def _detail_text(value):
    if isinstance(value, (list, tuple)):
        return " ".join(str(item) for item in value)
    return str(value)


def api_exception_handler(exc, context):
    """Return ``{"detail": ..., "errors": ...}`` for every DRF error.

    ``errors`` holds the field map for validation failures and is ``None``
    for every other error kind, so clients can branch on it reliably.
    """
    if isinstance(exc, DjangoValidationError):
        messages = getattr(exc, "message_dict", None) or exc.messages
        exc = exceptions.ValidationError(messages)

    response = exception_handler(exc, context)
    if response is None:
        return None

    data = response.data
    if isinstance(data, dict):
        if set(data.keys()) == {"detail"}:
            detail = _detail_text(data["detail"])
            errors = None
        else:
            detail = (
                "Validation failed."
                if response.status_code == 400
                else _detail_text(data)
            )
            errors = data
    elif isinstance(data, list):
        detail = "Validation failed."
        errors = {"non_field_errors": data}
    else:
        detail = _detail_text(data)
        errors = None

    response.data = {"detail": detail, "errors": errors}
    return response
