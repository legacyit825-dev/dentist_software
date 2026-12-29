"""Staff management serializers."""

from django.contrib.auth.password_validation import validate_password
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.users.models import (
    Permission,
    Role,
    User,
    UserPermissionOverride,
)
from apps.users.services.profile_pictures import (
    delete_profile_picture,
    validate_profile_picture as validate_profile_picture_file,
)


class RoleSerializer(serializers.ModelSerializer):
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = Role
        fields = ("id", "slug", "name", "description", "permissions")

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_permissions(self, obj):
        return sorted(
            obj.role_permissions.values_list("permission__slug", flat=True)
        )


class PermissionOverrideField(serializers.DictField):
    def get_attribute(self, instance):
        return {
            override.permission.slug: override.effect
            for override in instance.permission_overrides.select_related(
                "permission"
            )
        }


class StaffSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        required=False,
        validators=[validate_password],
    )
    role = serializers.PrimaryKeyRelatedField(
        queryset=Role.objects.filter(is_active=True)
    )
    permissions = serializers.SerializerMethodField()
    permission_overrides = PermissionOverrideField(required=False)
    profile_picture = serializers.FileField(required=False, allow_null=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "name",
            "slug",
            "profile_picture",
            "role",
            "permissions",
            "permission_overrides",
            "phone",
            "specialization",
            "license_number",
            "is_active",
            "password",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "slug", "created_at", "updated_at")

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_permissions(self, obj):
        return sorted(obj.permission_slugs())

    def validate_profile_picture(self, value):
        if value is None:
            return value
        try:
            validate_profile_picture_file(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc))
        return value

    def validate_permission_overrides(self, value):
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

        actor = self.context["request"].user
        for slug, effect in value.items():
            if effect not in (
                UserPermissionOverride.Effect.ALLOW,
                UserPermissionOverride.Effect.DENY,
            ):
                raise serializers.ValidationError(
                    f"Invalid effect for {slug}."
                )
            if not actor.is_superuser and not actor.has_clinic_permission(
                slug
            ):
                raise serializers.ValidationError(
                    f"You cannot modify {slug}."
                )
        return value

    def _apply_permission_overrides(self, user, overrides):
        user.permission_overrides.all().delete()
        if not overrides:
            return
        permissions = Permission.objects.in_bulk(
            list(overrides.keys()),
            field_name="slug",
        )
        UserPermissionOverride.objects.bulk_create(
            [
                UserPermissionOverride(
                    user=user,
                    permission=permissions[slug],
                    effect=effect,
                )
                for slug, effect in overrides.items()
            ]
        )
        if hasattr(user, "_permission_slugs_cache"):
            del user._permission_slugs_cache

    def validate(self, attrs):
        instance = self.instance
        request = self.context["request"]

        if instance is None and not attrs.get("password"):
            raise serializers.ValidationError(
                {"password": "This field is required."}
            )

        if instance is not None:
            if instance.pk == request.user.pk:
                if "role" in attrs and attrs["role"].pk != instance.role_id:
                    raise serializers.ValidationError(
                        {"role": "You cannot change your own role."}
                    )
                if attrs.get("is_active") is False:
                    raise serializers.ValidationError(
                        {"is_active": "You cannot deactivate your own account."}
                    )

            losing_admin = (
                instance.role_id
                and instance.role.slug == "clinic-admin"
                and (
                    (
                        "role" in attrs
                        and attrs["role"].slug != "clinic-admin"
                    )
                    or attrs.get("is_active") is False
                )
            )
            if losing_admin:
                other_admins = User.objects.filter(
                    clinic=instance.clinic,
                    role__slug="clinic-admin",
                    is_active=True,
                ).exclude(pk=instance.pk)
                if not other_admins.exists():
                    raise serializers.ValidationError(
                        {
                            "detail": (
                                "At least one active clinic admin is required."
                            )
                        }
                    )

        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        overrides = validated_data.pop("permission_overrides", {})
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        self._apply_permission_overrides(user, overrides)
        return user

    def update(self, instance, validated_data):
        old_picture = instance.profile_picture
        password = validated_data.pop("password", None)
        overrides = validated_data.pop("permission_overrides", None)
        instance = super().update(instance, validated_data)
        if password:
            instance.set_password(password)
            instance.save(update_fields=["password", "updated_at"])
        if overrides is not None:
            self._apply_permission_overrides(instance, overrides)
        new_name = instance.profile_picture.name if instance.profile_picture else ""
        if old_picture and old_picture.name and old_picture.name != new_name:
            delete_profile_picture(old_picture)
        return instance


class SetPasswordSerializer(serializers.Serializer):
    password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
    )
