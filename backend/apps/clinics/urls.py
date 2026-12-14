"""App URL contract."""

from django.urls import path

from apps.clinics.views.clinics import ClinicProfileView

urlpatterns = [
    path(
        "current/",
        ClinicProfileView.as_view(),
        name="clinic-current",
    ),
]
