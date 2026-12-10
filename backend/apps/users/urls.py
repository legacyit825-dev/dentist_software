"""App URL contract."""

from django.urls import path

from apps.users.router import urls_patterns
from apps.users.views.auth import (
    ChangePasswordView,
    LoginView,
    LogoutView,
    MeView,
    RefreshTokenView,
    VerifyTokenView,
)

urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path(
        "auth/change-password/",
        ChangePasswordView.as_view(),
        name="auth-change-password",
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
] + urls_patterns
