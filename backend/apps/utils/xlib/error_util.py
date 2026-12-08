"""Centralized error resolution."""

from apps.utils.xlib.enums.errors import ERROR_MAP, ErrorEnum


def resolve_error(code: ErrorEnum, default: str | None = None) -> str:
    return ERROR_MAP.get(code, default or str(code))
