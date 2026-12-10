"""Root URL dispatcher, versioned."""

from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

from apps.utils.views.health import HealthView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("healthz/", HealthView.as_view(), name="healthz"),
    path("v1/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "v1/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    path(
        "v1/redoc/",
        SpectacularRedocView.as_view(url_name="schema"),
        name="redoc",
    ),
    path("v1/clinics/", include("apps.clinics.urls")),
    path("v1/subscriptions/", include("apps.subscriptions.urls")),
    path("v1/users/", include("apps.users.urls")),
    path("v1/services/", include("apps.services.urls")),
    path("v1/patients/", include("apps.patients.urls")),
    path("v1/appointments/", include("apps.appointments.urls")),
    path("v1/records/", include("apps.records.urls")),
    path("v1/treatments/", include("apps.treatments.urls")),
    path("v1/billing/", include("apps.billing.urls")),
    path("v1/inventory/", include("apps.inventory.urls")),
    path("v1/notifications/", include("apps.notifications.urls")),
    path("v1/dashboard/", include("apps.dashboard.urls")),
    path("v1/utils/", include("apps.utils.urls")),
]
