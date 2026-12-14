"""Invitation serializers."""

from datetime import timedelta

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.subscriptions.services.plans import can_add_staff, within_limit
from apps.users.models import (
    Invitation,
    Permission,
    Role,
    User,
    UserPermissionOverride,
)
from apps.users.serializers.auth import ClinicLiteSerializer, RoleLiteSerializer
from apps.utils.commons.emails import send_invitation_email


def _validate_overrides(value, actor):
    if not isinstance(value, dict):
        raise serializers.ValidationError("Use a permission/effect map.")
    permissions = Permission.objects.in_bulk(
        list(value.keys()),
        field_name="slug",
    )
    unknown = set(value) - set(permissions)
    if unknown:
        raise serializers.ValidationError(
            f"Unknown permissions: {', '.join(sorted(unknown))}."
        )
    for slug, effect in value.items():
        if effect not in (
            UserPermissionOverride.Effect.ALLOW,
            UserPermissionOverride.Effect.DENY,
        ):
            raise serializers.ValidationError(
                f"Invalid effect for {slug}."
            )
        if not actor.is_superuser and not actor.has_clinic_permission(slug):
            raise serializers.ValidationError(
                f"You cannot modify {slug}."
            )
    return value


class InvitationSerializer(serializers.ModelSerializer):
    role = serializers.PrimaryKeyRelatedField(
        queryset=Role.objects.filter(is_active=True)
    )

    class Meta:
        model = Invitation
        fields = (
            "id",
            "email",
            "name",
            "role",
            "status",
            "permission_overrides",
            "token",
            "expires_at",
            "accepted_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "status",
            "token",
            "expires_at",
            "accepted_at",
            "created_at",
            "updated_at",
        )

    def validate_email(self, value):
        request = self.context["request"]
        clinic = request.user.clinic
        if User.all_objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        if Invitation.objects.filter(
            clinic=clinic,
            email__iexact=value,
            status=Invitation.Status.PENDING,
        ).exists():
            raise serializers.ValidationError(
                "This email already has a pending invitation."
            )
        return value

    def validate_permission_overrides(self, value):
        return _validate_overrides(value, self.context["request"].user)

    def validate(self, attrs):
        if not can_add_staff(self.context["request"].user.clinic):
            raise serializers.ValidationError(
                {"detail": "Your plan's staff limit has been reached."}
            )
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        invitation = Invitation.objects.create(
            clinic=request.user.clinic,
            invited_by=request.user,
            expires_at=timezone.now()
            + timedelta(days=settings.INVITATION_TTL_DAYS),
            **validated_data,
        )
        send_invitation_email(invitation)
        return invitation


class InvitationPreviewSerializer(serializers.ModelSerializer):
    clinic = ClinicLiteSerializer(read_only=True)
    role = RoleLiteSerializer(read_only=True)

    class Meta:
        model = Invitation
        fields = (
            "email",
            "name",
            "clinic",
            "role",
            "status",
            "expires_at",
        )


class InvitationAcceptSerializer(serializers.Serializer):
    token = serializers.CharField()
    name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True,
    )
    password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
    )

    def validate(self, attrs):
        invitation = (
            Invitation.objects.select_related("clinic", "role")
            .filter(token=attrs["token"])
            .first()
        )
        if invitation is None:
            raise serializers.ValidationError("Invalid invitation.")
        if invitation.status != Invitation.Status.PENDING:
            raise serializers.ValidationError(
                "This invitation is no longer valid."
            )
        if invitation.is_expired():
            invitation.mark_expired()
            raise serializers.ValidationError("This invitation has expired.")
        if User.all_objects.filter(
            email__iexact=invitation.email
        ).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )

        active_staff = User.objects.filter(
            clinic=invitation.clinic,
            is_active=True,
        ).count()
        if not within_limit(invitation.clinic, "max_staff", active_staff):
            raise serializers.ValidationError(
                "Your clinic's staff limit has been reached."
            )

        attrs["invitation"] = invitation
        return attrs

    def create(self, validated_data):
        invitation = validated_data["invitation"]
        password = validated_data["password"]
        name = validated_data.get("name") or invitation.name or invitation.email

        with transaction.atomic():
            user = User.objects.create_user(
                invitation.email,
                password,
                name=name,
                clinic=invitation.clinic,
                role=invitation.role,
            )
            permissions = Permission.objects.in_bulk(
                list(invitation.permission_overrides.keys()),
                field_name="slug",
            )
            UserPermissionOverride.objects.bulk_create(
                [
                    UserPermissionOverride(
                        user=user,
                        permission=permissions[slug],
                        effect=effect,
                    )
                    for slug, effect in invitation.permission_overrides.items()
                    if slug in permissions
                ]
            )
            invitation.status = Invitation.Status.ACCEPTED
            invitation.accepted_at = timezone.now()
            invitation.accepted_by = user
            invitation.save(
                update_fields=[
                    "status",
                    "accepted_at",
                    "accepted_by",
                    "updated_at",
                ]
            )
        return user
