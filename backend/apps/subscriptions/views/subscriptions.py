"""Plan catalog and clinic subscription endpoints (read-only)."""

from drf_spectacular.utils import extend_schema
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.subscriptions.models import Plan, Subscription
from apps.subscriptions.serializers.subscriptions import (
    PlanSerializer,
    SubscriptionSerializer,
)
from apps.subscriptions.services.plans import get_active_subscription
from apps.utils.commons.mixins import (
    ClinicScopedViewSetMixin,
    ModulePermissionMixin,
)


@extend_schema(tags=["Clinic"])
class PlanViewSet(
    ModulePermissionMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    module = "clinic"
    queryset = Plan.objects.filter(is_active=True).order_by(
        "price_monthly",
        "id",
    )
    serializer_class = PlanSerializer
    lookup_field = "pk"


@extend_schema(tags=["Clinic"])
class SubscriptionViewSet(
    ClinicScopedViewSetMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    module = "clinic"
    queryset = Subscription.objects.select_related("plan")
    serializer_class = SubscriptionSerializer

    @extend_schema(
        tags=["Clinic"],
        responses=SubscriptionSerializer(allow_null=True),
    )
    @action(detail=False, methods=["get"], url_path="current")
    def current(self, request):
        subscription = get_active_subscription(self.get_clinic())
        if subscription is None:
            return Response(None)
        return Response(SubscriptionSerializer(subscription).data)
