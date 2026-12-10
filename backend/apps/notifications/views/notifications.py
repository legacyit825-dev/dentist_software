"""Notification endpoints (the current user's inbox)."""

from django.utils import timezone
from rest_framework import filters, mixins, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.notifications.models import Notification
from apps.notifications.serializers.notifications import NotificationSerializer
from apps.utils.commons.mixins import ModulePermissionMixin


class NotificationViewSet(
    ModulePermissionMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    module = "notifications"
    permission_map = {
        "read": "notifications-view",
        "read_all": "notifications-view",
    }
    queryset = Notification.objects.select_related("clinic", "user")
    serializer_class = NotificationSerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["created_at", "read_at"]

    def get_queryset(self):
        queryset = super().get_queryset().filter(user=self.request.user)
        params = self.request.query_params
        if params.get("is_read") is not None:
            queryset = queryset.filter(
                is_read=params["is_read"].lower() in ("1", "true", "yes")
            )
        if params.get("type"):
            queryset = queryset.filter(type=params["type"])
        return queryset

    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        count = self.get_queryset().filter(is_read=False).count()
        return Response({"unread": count})

    @action(detail=True, methods=["post"], url_path="read")
    def read(self, request, pk=None):
        notification = self.get_object()
        notification.mark_read()
        return Response(self.get_serializer(notification).data)

    @action(detail=False, methods=["post"], url_path="read-all")
    def read_all(self, request):
        now = timezone.now()
        updated = (
            self.get_queryset()
            .filter(is_read=False)
            .update(is_read=True, read_at=now, updated_at=now)
        )
        return Response({"updated": updated})
