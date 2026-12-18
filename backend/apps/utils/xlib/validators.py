"""Custom validators shared across apps."""

from django.core.exceptions import ValidationError


def validate_non_blank(value):
    if not value or not value.strip():
        raise ValidationError("This field may not be blank.")


def normalize_choice_value(value):
    if not isinstance(value, str):
        return value
    normalized = value.strip().lower().replace("-", "_")
    return "_".join(normalized.split())


def normalize_tooth_number(value):
    if value is None or isinstance(value, bool):
        return value
    text = str(value).strip()
    if text.isdigit():
        return str(int(text))
    return text


def is_valid_tooth_number(value):
    if value in (None, ""):
        return True
    try:
        number = int(str(value).strip())
    except (TypeError, ValueError):
        return False
    return 1 <= number <= 32
