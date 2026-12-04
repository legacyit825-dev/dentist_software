"""App URL contract."""

from django.urls import path

from apps.utils.views.errors import ErrorMapView

urlpatterns = [
    path("errors/", ErrorMapView.as_view(), name="error-map"),
]
