"""Centralized error codes."""

from apps.utils.xlib.enums.base import BaseEnum


class ErrorEnum(BaseEnum):
    VALIDATION_ERROR = "VALIDATION_ERROR"
    NOT_FOUND = "NOT_FOUND"
    PERMISSION_DENIED = "PERMISSION_DENIED"
    AUTHENTICATION_REQUIRED = "AUTHENTICATION_REQUIRED"
    INTERNAL_ERROR = "INTERNAL_ERROR"


ERROR_MAP = {
    ErrorEnum.VALIDATION_ERROR: "The submitted data is invalid.",
    ErrorEnum.NOT_FOUND: "The requested resource was not found.",
    ErrorEnum.PERMISSION_DENIED: "You do not have permission to perform this action.",
    ErrorEnum.AUTHENTICATION_REQUIRED: "Authentication credentials were not provided.",
    ErrorEnum.INTERNAL_ERROR: "An unexpected error occurred.",
}
