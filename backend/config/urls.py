"""Root URL dispatcher, versioned."""

from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("v1/users/", include("apps.users.urls")),
    path("v1/patients/", include("apps.patients.urls")),
    path("v1/appointments/", include("apps.appointments.urls")),
    path("v1/treatments/", include("apps.treatments.urls")),
    path("v1/billing/", include("apps.billing.urls")),
    path("v1/notifications/", include("apps.notifications.urls")),
    path("v1/utils/", include("apps.utils.urls")),
]
