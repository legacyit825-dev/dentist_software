"""Staff invitation endpoints."""

import secrets
from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.users.models import Invitation
from apps.users.serializers.auth import LoginResponseSerializer
from apps.users.serializers.invitations import (
    InvitationAcceptSerializer,
    InvitationPreviewSerializer,
    InvitationSerializer,
)
from apps.users.services.tokens import issue_token_pair
from apps.utils.commons.emails import send_invitation_email
from apps.utils.commons.mixins import ClinicScopedViewSetMixin


@extend_schema(tags=["Staff"])
class InvitationViewSet(ClinicScopedViewSetMixin, viewsets.ModelViewSet):
    module = "staff"
    queryset = Invitation.objects.select_related(
        "clinic",
        "role",
        "invited_by",
    )
    serializer_class = InvitationSerializer

    def perform_create(self, serializer):
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        invitation = self.get_object()
        if invitation.status == Invitation.Status.PENDING:
            invitation.status = Invitation.Status.REVOKED
            invitation.save(update_fields=["status", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(
        tags=["Staff"],
        request=None,
        responses=InvitationSerializer,
    )
    @action(detail=True, methods=["post"], url_path="resend")
    def resend(self, request, pk=None):
        invitation = self.get_object()
        if invitation.status != Invitation.Status.PENDING:
            return Response(
                {"detail": "Only pending invitations can be resent."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        invitation.token = secrets.token_urlsafe(32)
        invitation.expires_at = timezone.now() + timedelta(
            days=settings.INVITATION_TTL_DAYS
        )
        invitation.save(
            update_fields=["token", "expires_at", "updated_at"]
        )
        send_invitation_email(invitation)
        return Response(self.get_serializer(invitation).data)

    @extend_schema(
        tags=["Staff"],
        request=None,
        responses=InvitationSerializer,
    )
    @action(detail=True, methods=["post"], url_path="revoke")
    def revoke(self, request, pk=None):
        invitation = self.get_object()
        if invitation.status == Invitation.Status.PENDING:
            invitation.status = Invitation.Status.REVOKED
            invitation.save(update_fields=["status", "updated_at"])
        return Response(self.get_serializer(invitation).data)


class InvitationPreviewView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["Staff"],
        parameters=[
            OpenApiParameter(
                "token",
                OpenApiTypes.STR,
                required=True,
                location=OpenApiParameter.QUERY,
            )
        ],
        responses=InvitationPreviewSerializer,
    )
    def get(self, request):
        token = request.query_params.get("token", "")
        invitation = (
            Invitation.objects.select_related("clinic", "role")
            .filter(token=token)
            .first()
        )
        if invitation is None:
            raise NotFound("Invitation not found.")
        if invitation.status != Invitation.Status.PENDING:
            raise NotFound("This invitation is no longer valid.")
        if invitation.is_expired():
            invitation.mark_expired()
            raise NotFound("This invitation has expired.")
        return Response(InvitationPreviewSerializer(invitation).data)


class InvitationAcceptView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "invitation-accept"
    serializer_class = InvitationAcceptSerializer

    @extend_schema(
        tags=["Staff"],
        request=InvitationAcceptSerializer,
        responses={200: LoginResponseSerializer},
    )
    def post(self, request):
        serializer = InvitationAcceptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            issue_token_pair(user),
            status=status.HTTP_200_OK,
        )
