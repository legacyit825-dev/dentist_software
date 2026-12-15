"""JWT authentication endpoints (login / refresh / logout / me)."""

from django.conf import settings
from django.contrib.auth import logout
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import (
    TokenRefreshSerializer,
    TokenVerifySerializer,
)
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView, TokenVerifyView

from apps.users.models import User
from apps.users.serializers.auth import (
    ChangePasswordSerializer,
    GoogleLoginSerializer,
    GoogleSignupSerializer,
    JWTPairSerializer,
    LoginResponseSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    PlatformLoginSerializer,
    SignupSerializer,
    UserSerializer,
)
from apps.users.services.google_oauth import (
    resolve_clinic_user,
    resolve_platform_user,
    verify_google_id_token,
)
from apps.users.services.tokens import issue_token_pair
from apps.utils.commons.emails import (
    send_password_reset_email,
    send_welcome_email,
)


def _revoke_refresh_tokens(user):
    """Blacklist every outstanding refresh token for ``user``."""
    from rest_framework_simplejwt.token_blacklist.models import (
        BlacklistedToken,
        OutstandingToken,
    )

    for token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=token)


LogoutRequestSerializer = inline_serializer(
    name="LogoutRequest",
    fields={
        "refresh": serializers.CharField(required=False),
        "refresh_token": serializers.CharField(required=False),
    },
)

PasswordResetResponseSerializer = inline_serializer(
    name="PasswordResetResponse",
    fields={"detail": serializers.CharField()},
)


def _password_reset_url(user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    return f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"
    serializer_class = JWTPairSerializer

    @extend_schema(
        tags=["Auth"],
        request=JWTPairSerializer,
        responses={200: LoginResponseSerializer},
    )
    def post(self, request):
        serializer = JWTPairSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        if serializer.user.is_platform_admin:
            raise PermissionDenied("Use the platform login endpoint.")
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class GoogleLoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "google-login"
    serializer_class = GoogleLoginSerializer

    @extend_schema(
        tags=["Auth"],
        request=GoogleLoginSerializer,
        responses={200: LoginResponseSerializer},
    )
    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        identity = verify_google_id_token(
            serializer.validated_data["id_token"]
        )
        user = resolve_clinic_user(identity)
        return Response(
            issue_token_pair(user),
            status=status.HTTP_200_OK,
        )


class SignupView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "signup"
    serializer_class = SignupSerializer

    @extend_schema(
        tags=["Auth"],
        request=SignupSerializer,
        responses={201: LoginResponseSerializer},
    )
    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user, clinic, subscription = serializer.save()
        send_welcome_email(user, subscription.ends_on)
        return Response(
            issue_token_pair(user),
            status=status.HTTP_201_CREATED,
        )


class GoogleSignupView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "google-signup"
    serializer_class = GoogleSignupSerializer

    @extend_schema(
        tags=["Auth"],
        request=GoogleSignupSerializer,
        responses={201: LoginResponseSerializer},
    )
    def post(self, request):
        serializer = GoogleSignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user, clinic, subscription = serializer.save()
        send_welcome_email(user, subscription.ends_on)
        return Response(
            issue_token_pair(user),
            status=status.HTTP_201_CREATED,
        )


class PlatformGoogleLoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "platform-google-login"
    serializer_class = GoogleLoginSerializer

    @extend_schema(
        tags=["Platform Auth"],
        request=GoogleLoginSerializer,
        responses={200: LoginResponseSerializer},
    )
    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        identity = verify_google_id_token(
            serializer.validated_data["id_token"]
        )
        user = resolve_platform_user(identity)
        return Response(
            issue_token_pair(user),
            status=status.HTTP_200_OK,
        )


class PlatformLoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "platform-login"
    serializer_class = PlatformLoginSerializer

    @extend_schema(
        tags=["Platform Auth"],
        request=PlatformLoginSerializer,
        responses={200: LoginResponseSerializer},
    )
    def post(self, request):
        serializer = PlatformLoginSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        return Response(
            issue_token_pair(serializer.validated_data["user"]),
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        tags=["Auth"],
        request=LogoutRequestSerializer,
        responses={204: None},
    )
    def post(self, request):
        refresh = request.data.get("refresh") or request.data.get("refresh_token")
        if refresh:
            try:
                RefreshToken(refresh).blacklist()
            except TokenError:
                pass
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChangePasswordView(APIView):
    @extend_schema(
        tags=["Auth"],
        request=ChangePasswordSerializer,
        responses={204: None},
    )
    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password", "updated_at"])
        update_session_auth_hash(request, user)
        _revoke_refresh_tokens(user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password-reset"

    @extend_schema(
        tags=["Auth"],
        request=PasswordResetRequestSerializer,
        responses={200: PasswordResetResponseSerializer},
    )
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(
            email__iexact=serializer.validated_data["email"],
            is_active=True,
        ).first()
        if user:
            send_password_reset_email(user, _password_reset_url(user))
        return Response(
            {
                "detail": (
                    "If that email is registered, a reset link has been sent."
                )
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password-reset"

    @extend_schema(
        tags=["Auth"],
        request=PasswordResetConfirmSerializer,
        responses={204: None},
    )
    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        _revoke_refresh_tokens(user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    @extend_schema(tags=["Auth"], responses=UserSerializer)
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    @extend_schema(
        tags=["Auth"],
        request=UserSerializer,
        responses=UserSerializer,
    )
    def patch(self, request):
        serializer = UserSerializer(
            request.user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class RefreshTokenView(TokenRefreshView):
    @extend_schema(
        tags=["Auth"],
        request=TokenRefreshSerializer,
        responses=TokenRefreshSerializer,
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class VerifyTokenView(TokenVerifyView):
    @extend_schema(
        tags=["Auth"],
        request=TokenVerifySerializer,
        responses={200: None},
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)
