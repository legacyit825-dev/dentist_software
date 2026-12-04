"""Root URL dispatcher, versioned."""

from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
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
