"""Platform administrator routes."""

from django.urls import path
from rest_framework.routers import SimpleRouter

from apps.platform_admin.views import (
    PlatformAppointmentViewSet,
    PlatformAuditLogViewSet,
    PlatformClinicViewSet,
    PlatformFollowUpViewSet,
    PlatformInventoryCategoryViewSet,
    PlatformInventoryItemViewSet,
    PlatformInvoiceViewSet,
    PlatformMeView,
    PlatformNotificationViewSet,
    PlatformPatientViewSet,
    PlatformPaymentViewSet,
    PlatformPlanViewSet,
    PlatformPrescriptionViewSet,
    PlatformQueueEntryViewSet,
    PlatformServiceViewSet,
    PlatformStockTransactionViewSet,
    PlatformSubscriptionViewSet,
    PlatformToothRecordViewSet,
    PlatformTreatmentViewSet,
    PlatformUserViewSet,
    PlatformVisitViewSet,
)
from apps.users.views.auth import (
    PlatformGoogleLoginView,
    PlatformLoginView,
)

router = SimpleRouter()
router.register("plans", PlatformPlanViewSet, basename="platform-plan")
router.register("clinics", PlatformClinicViewSet, basename="platform-clinic")
router.register(
    "subscriptions",
    PlatformSubscriptionViewSet,
    basename="platform-subscription",
)
router.register("users", PlatformUserViewSet, basename="platform-user")
router.register("patients", PlatformPatientViewSet, basename="platform-patient")
router.register(
    "appointments",
    PlatformAppointmentViewSet,
    basename="platform-appointment",
)
router.register(
    "queue",
    PlatformQueueEntryViewSet,
    basename="platform-queue",
)
router.register("visits", PlatformVisitViewSet, basename="platform-visit")
router.register(
    "tooth-records",
    PlatformToothRecordViewSet,
    basename="platform-tooth-record",
)
router.register(
    "prescriptions",
    PlatformPrescriptionViewSet,
    basename="platform-prescription",
)
router.register(
    "treatments",
    PlatformTreatmentViewSet,
    basename="platform-treatment",
)
router.register(
    "follow-ups",
    PlatformFollowUpViewSet,
    basename="platform-follow-up",
)
router.register("invoices", PlatformInvoiceViewSet, basename="platform-invoice")
router.register("payments", PlatformPaymentViewSet, basename="platform-payment")
router.register("services", PlatformServiceViewSet, basename="platform-service")
router.register(
    "inventory-categories",
    PlatformInventoryCategoryViewSet,
    basename="platform-inventory-category",
)
router.register(
    "inventory-items",
    PlatformInventoryItemViewSet,
    basename="platform-inventory-item",
)
router.register(
    "stock-transactions",
    PlatformStockTransactionViewSet,
    basename="platform-stock-transaction",
)
router.register(
    "notifications",
    PlatformNotificationViewSet,
    basename="platform-notification",
)
router.register("audit", PlatformAuditLogViewSet, basename="platform-audit")

urlpatterns = [
    path("auth/login/", PlatformLoginView.as_view(), name="platform-login"),
    path(
        "auth/google/",
        PlatformGoogleLoginView.as_view(),
        name="platform-google-login",
    ),
    path("auth/me/", PlatformMeView.as_view(), name="platform-me"),
] + router.urls
