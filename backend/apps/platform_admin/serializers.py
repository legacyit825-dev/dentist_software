"""Serializers for platform administration."""

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.clinics.models import Clinic
from apps.platform_admin.models import AuditLog
from apps.subscriptions.models import Plan, Subscription
from apps.subscriptions.services.plans import get_active_subscription
from apps.users.models import User
from apps.users.serializers.auth import ClinicLiteSerializer, RoleLiteSerializer


class PlatformPlanSerializer(serializers.ModelSerializer):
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
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


class PlatformSubscriptionSerializer(serializers.ModelSerializer):
    clinic_name = serializers.CharField(source="clinic.name", read_only=True)
    plan_name = serializers.CharField(source="plan.name", read_only=True)

    class Meta:
        model = Subscription
        fields = (
            "id",
            "clinic",
            "clinic_name",
            "plan",
            "plan_name",
            "billing_cycle",
            "price_paid",
            "starts_on",
            "ends_on",
            "status",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "clinic_name",
            "plan_name",
            "created_at",
            "updated_at",
        )


class PlatformClinicSerializer(serializers.ModelSerializer):
    active_subscription = serializers.SerializerMethodField()

    class Meta:
        model = Clinic
        fields = (
            "id",
            "slug",
            "name",
            "address",
            "phone",
            "email",
            "logo_path",
            "registration_number",
            "tax_id",
            "website",
            "timezone",
            "billing_email",
            "billing_phone",
            "is_active",
            "active_subscription",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    @extend_schema_field(
        serializers.DictField(allow_null=True)
    )
    def get_active_subscription(self, obj):
        subscription = get_active_subscription(obj)
        if subscription is None:
            return None
        return {
            "id": subscription.pk,
            "plan": subscription.plan.name,
            "status": subscription.status,
            "ends_on": (
                subscription.ends_on.isoformat()
                if subscription.ends_on
                else None
            ),
        }


class PlatformUserSerializer(serializers.ModelSerializer):
    clinic = ClinicLiteSerializer(read_only=True)
    role = RoleLiteSerializer(read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "name",
            "slug",
            "profile_picture",
            "clinic",
            "role",
            "phone",
            "specialization",
            "is_active",
            "is_platform_admin",
            "last_login",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source="actor.email", read_only=True)

    class Meta:
        model = AuditLog
        fields = (
            "id",
            "actor",
            "actor_email",
            "action",
            "target_type",
            "target_id",
            "clinic",
            "metadata",
            "ip_address",
            "created_at",
        )
        read_only_fields = fields
