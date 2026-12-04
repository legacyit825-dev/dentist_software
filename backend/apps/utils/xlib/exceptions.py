"""Custom domain exceptions."""

from rest_framework.exceptions import APIException

from apps.utils.xlib.enums.errors import ErrorEnum


class DomainException(APIException):
    status_code = 400
    default_code = ErrorEnum.VALIDATION_ERROR.value

    def __init__(self, detail=None, code=None):
        self.code = code or self.default_code
        super().__init__(detail=detail, code=self.code)
