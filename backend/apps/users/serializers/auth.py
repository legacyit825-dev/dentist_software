"""Authentication and user serializers."""

from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.db import transaction
from django.utils import timezone
from django.utils.http import urlsafe_base64_decode
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.clinics.models import Clinic
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Role, User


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
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "name",
            "slug",
            "clinic",
            "role",
            "permissions",
            "phone",
            "specialization",
            "license_number",
            "is_active",
            "is_staff",
            "is_superuser",
            "is_platform_admin",
        )
        read_only_fields = (
            "id",
            "email",
            "slug",
            "clinic",
            "role",
            "permissions",
            "is_active",
            "is_staff",
            "is_superuser",
            "is_platform_admin",
        )

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_permissions(self, obj):
        return sorted(obj.permission_slugs())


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


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
    )

    def validate_current_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError(
                "Current password is incorrect."
            )
        return value


class SignupSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
    )
    name = serializers.CharField(max_length=150)
    clinic_name = serializers.CharField(max_length=200)
    clinic_phone = serializers.CharField(
        max_length=30,
        required=False,
        allow_blank=True,
    )
    clinic_address = serializers.CharField(
        max_length=255,
        required=False,
        allow_blank=True,
    )

    def validate_email(self, value):
        if User.all_objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value

    def validate(self, attrs):
        plan = Plan.objects.filter(slug="basic", is_active=True).first()
        if plan is None:
            raise serializers.ValidationError(
                "The basic trial plan is not available."
            )
        try:
            role = Role.objects.get(slug="clinic-admin")
        except Role.DoesNotExist:
            raise serializers.ValidationError(
                "The clinic admin role is not configured."
            )
        attrs["plan"] = plan
        attrs["role"] = role
        return attrs

    def create(self, validated_data):
        with transaction.atomic():
            clinic = Clinic.objects.create(
                name=validated_data["clinic_name"],
                phone=validated_data.get("clinic_phone", ""),
                address=validated_data.get("clinic_address", ""),
                email=validated_data["email"],
            )
            user = User.objects.create_user(
                validated_data["email"],
                validated_data["password"],
                name=validated_data["name"],
                clinic=clinic,
                role=validated_data["role"],
            )
            today = timezone.localdate()
            subscription = Subscription.objects.create(
                clinic=clinic,
                plan=validated_data["plan"],
                billing_cycle=Subscription.BillingCycle.MONTHLY,
                price_paid=0,
                starts_on=today,
                ends_on=today + timedelta(
                    days=settings.FREE_TRIAL_DAYS
                ),
                status=Subscription.Status.TRIALING,
            )
        return user, clinic, subscription


class GoogleLoginSerializer(serializers.Serializer):
    id_token = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )


class PlatformLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        request = self.context.get("request")
        user = authenticate(
            request=request,
            email=attrs["email"],
            password=attrs["password"],
        )
        if user is None or not user.is_platform_admin:
            raise AuthenticationFailed("Invalid platform credentials.")
        attrs["user"] = user
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
    )

    def validate(self, attrs):
        try:
            user_id = urlsafe_base64_decode(attrs["uid"]).decode()
            user = User.objects.get(pk=user_id, is_active=True)
        except (
            TypeError,
            ValueError,
            OverflowError,
            UnicodeDecodeError,
            User.DoesNotExist,
        ):
            user = None
        if user is None or not default_token_generator.check_token(
            user,
            attrs["token"],
        ):
            raise serializers.ValidationError(
                "Invalid or expired reset link."
            )
        attrs["user"] = user
        return attrs

    def save(self):
        user = self.validated_data["user"]
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password", "updated_at"])
        return user


class LoginResponseSerializer(serializers.Serializer):
    access = serializers.CharField(read_only=True)
    refresh = serializers.CharField(read_only=True)
    user = UserSerializer(read_only=True)


class JWTPairSerializer(TokenObtainPairSerializer):
    """Email/password login returning access + refresh tokens and the user."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["email"] = user.email
        token["name"] = user.name
        token["clinic_id"] = user.clinic_id
        token["role"] = user.role.slug if user.role_id else None
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data
