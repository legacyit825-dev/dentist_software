"""Service endpoints."""

from rest_framework import filters, viewsets

from apps.services.models import Service
from apps.services.serializers.services import ServiceSerializer
from apps.utils.commons.mixins import ClinicScopedViewSetMixin


class ServiceViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "services"
    queryset = Service.objects.select_related("clinic")
    serializer_class = ServiceSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["name", "description"]
