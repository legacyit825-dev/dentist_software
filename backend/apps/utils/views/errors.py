"""Public error map endpoint."""

from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.utils.xlib.enums.errors import ERROR_MAP


class ErrorMapView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                code.value if hasattr(code, "value") else str(code): message
                for code, message in ERROR_MAP.items()
            }
        )
