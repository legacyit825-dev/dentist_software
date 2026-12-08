"""Admin registrations for the subscriptions app."""

from django.contrib import admin

from apps.subscriptions.models import Plan, Subscription


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "slug",
        "price_monthly",
        "max_staff",
        "max_patients",
        "is_active",
    )
    list_filter = ("is_active", "dashboard_level", "reports_level")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = (
        "clinic",
        "plan",
        "status",
        "billing_cycle",
        "starts_on",
        "ends_on",
    )
    list_filter = ("status", "billing_cycle", "plan")
    search_fields = ("clinic__name", "plan__name")
    autocomplete_fields = ("clinic", "plan")
