"""Public error map endpoint and JSON fallbacks for Django errors."""

from django.http import JsonResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.utils.xlib.enums.errors import ERROR_MAP, ErrorEnum
from apps.utils.xlib.error_util import resolve_error


def _envelope(detail):
    return {"detail": detail, "errors": None}


class ErrorMapView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["System"],
        responses=OpenApiTypes.OBJECT,
    )
    def get(self, request):
        return Response(
            {
                code.value if hasattr(code, "value") else str(code): message
                for code, message in ERROR_MAP.items()
            }
        )


def not_found(request, exception):
    return JsonResponse(
        _envelope(resolve_error(ErrorEnum.NOT_FOUND)),
        status=404,
    )


def server_error(request):
    return JsonResponse(
        _envelope(resolve_error(ErrorEnum.INTERNAL_ERROR)),
        status=500,
    )
