"""Custom validators shared across apps."""

from django.core.exceptions import ValidationError


def validate_non_blank(value):
    if not value or not value.strip():
        raise ValidationError("This field may not be blank.")
