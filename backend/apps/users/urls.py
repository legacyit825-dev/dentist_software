"""App URL contract."""

from django.urls import path

from apps.users.router import urls_patterns
from apps.users.views.invitations import (
    InvitationAcceptView,
    InvitationPreviewView,
)
from apps.users.views.auth import (
    ChangePasswordView,
    GoogleLoginView,
    GoogleSignupView,
    LoginView,
    LogoutView,
    MeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RefreshTokenView,
    SignupView,
    VerifyTokenView,
)

urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/google/", GoogleLoginView.as_view(), name="auth-google"),
    path(
        "auth/google/signup/",
        GoogleSignupView.as_view(),
        name="auth-google-signup",
    ),
    path("auth/signup/", SignupView.as_view(), name="auth-signup"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path(
        "auth/change-password/",
        ChangePasswordView.as_view(),
        name="auth-change-password",
    ),
    path(
        "auth/password-reset/",
        PasswordResetRequestView.as_view(),
        name="auth-password-reset",
    ),
    path(
        "auth/password-reset/confirm/",
        PasswordResetConfirmView.as_view(),
        name="auth-password-reset-confirm",
    ),
    path(
        "auth/token/refresh/",
        RefreshTokenView.as_view(),
        name="auth-token-refresh",
    ),
    path(
        "auth/token/verify/",
        VerifyTokenView.as_view(),
        name="auth-token-verify",
    ),
    path(
        "invitations/preview/",
        InvitationPreviewView.as_view(),
        name="invitation-preview",
    ),
    path(
        "invitations/accept/",
        InvitationAcceptView.as_view(),
        name="invitation-accept",
    ),
] + urls_patterns
