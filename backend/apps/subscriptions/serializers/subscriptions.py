"""Plan and subscription serializers."""

from rest_framework import serializers

from apps.subscriptions.models import Plan, Subscription


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plan
        fields = (
            "id",
            "slug",
            "name",
            "description",
            "price_monthly",
            "price_yearly",
            "max_staff",
            "max_patients",
            "max_visits_per_month",
            "sms_enabled",
            "followup_reminders",
            "inventory_enabled",
            "staff_alerts_enabled",
            "dashboard_level",
            "reports_level",
            "backup_frequency",
            "support_level",
            "is_active",
        )
        read_only_fields = fields


class SubscriptionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)

    class Meta:
        model = Subscription
        fields = (
            "id",
            "clinic",
            "plan",
            "billing_cycle",
            "price_paid",
            "starts_on",
            "ends_on",
            "status",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
