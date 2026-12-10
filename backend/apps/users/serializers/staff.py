"""Staff management serializers."""

from django.contrib.auth.password_validation import validate_password
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.users.models import Role, User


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


class StaffSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        required=False,
        validators=[validate_password],
    )
    role = serializers.PrimaryKeyRelatedField(
        queryset=Role.objects.filter(is_active=True)
    )

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "name",
            "slug",
            "role",
            "phone",
            "specialization",
            "license_number",
            "is_active",
            "password",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "slug", "created_at", "updated_at")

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
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        instance = super().update(instance, validated_data)
        if password:
            instance.set_password(password)
            instance.save(update_fields=["password", "updated_at"])
        return instance


class SetPasswordSerializer(serializers.Serializer):
    password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
    )
