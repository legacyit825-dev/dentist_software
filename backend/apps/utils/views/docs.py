"""Documentation views that can be disabled outside development."""

from django.conf import settings
from django.http import Http404
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)


class DocsEnabledMixin:
    def dispatch(self, request, *args, **kwargs):
        if not getattr(settings, "API_DOCS_ENABLED", settings.DEBUG):
            raise Http404
        return super().dispatch(request, *args, **kwargs)


class SchemaView(DocsEnabledMixin, SpectacularAPIView):
    pass


class SwaggerView(DocsEnabledMixin, SpectacularSwaggerView):
    pass


class RedocView(DocsEnabledMixin, SpectacularRedocView):
    pass
