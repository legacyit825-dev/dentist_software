"""Authentication and user serializers."""

from django.contrib.auth import authenticate
from rest_framework import serializers

from apps.users.models import User


class ClinicLiteSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    slug = serializers.SlugField()
    name = serializers.CharField()


class RoleLiteSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    slug = serializers.SlugField()
    name = serializers.CharField()


class UserSerializer(serializers.ModelSerializer):
    clinic = ClinicLiteSerializer(read_only=True)
    role = RoleLiteSerializer(read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "name",
            "slug",
            "clinic",
            "role",
            "phone",
            "specialization",
            "license_number",
            "is_active",
            "is_staff",
        )
        read_only_fields = (
            "id",
            "email",
            "slug",
            "clinic",
            "role",
            "is_active",
            "is_staff",
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        request = self.context.get("request")
        user = authenticate(
            request=request,
            email=attrs["email"],
            password=attrs["password"],
        )
        if user is None:
            raise serializers.ValidationError("Invalid email or password.")
        attrs["user"] = user
        return attrs
