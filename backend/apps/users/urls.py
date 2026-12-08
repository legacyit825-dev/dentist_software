"""App URL contract."""

from django.urls import path

from apps.users.router import urls_patterns
from apps.users.views.auth import LoginView, LogoutView, MeView

urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
] + urls_patterns
