"""Parsers that turn raw query strings into validated values."""

from django.utils.dateparse import parse_date
from rest_framework.exceptions import ValidationError

TRUE_VALUES = {"1", "true", "yes"}
FALSE_VALUES = {"0", "false", "no"}


def _raw(params, name):
    value = params.get(name)
    if value is None or value == "":
        return None
    return value


def parse_bool(params, name):
    value = _raw(params, name)
    if value is None:
        return None
    normalized = value.strip().lower()
    if normalized in TRUE_VALUES:
        return True
    if normalized in FALSE_VALUES:
        return False
    raise ValidationError({name: "Use true or false."})


def parse_int(params, name):
    value = _raw(params, name)
    if value is None:
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        raise ValidationError({name: "Must be a whole number."})


def parse_date_param(params, name):
    value = _raw(params, name)
    if value is None:
        return None
    parsed = parse_date(value)
    if parsed is None:
        raise ValidationError({name: "Invalid date. Use YYYY-MM-DD."})
    return parsed


def parse_choice(params, name, choices):
    value = _raw(params, name)
    if value is None:
        return None
    allowed = list(choices)
    if value not in allowed:
        raise ValidationError(
            {name: f"Invalid value. Choose from: {', '.join(allowed)}."}
        )
    return value
