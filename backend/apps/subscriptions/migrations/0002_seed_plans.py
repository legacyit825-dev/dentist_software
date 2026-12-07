"""Seed the Basic, Pro and Premium plans from the product spec."""

from django.db import migrations

PLANS = [
    {
        "slug": "basic",
        "name": "Basic",
        "description": "For a small clinic with one or two dentists.",
        "price_monthly": "0.00",
        "price_yearly": None,
        "max_staff": 3,
        "max_patients": 1000,
        "sms_enabled": False,
        "followup_reminders": False,
        "inventory_enabled": False,
        "staff_alerts_enabled": False,
        "dashboard_level": "basic",
        "reports_level": "none",
        "backup_frequency": "weekly",
        "support_level": "email",
    },
    {
        "slug": "pro",
        "name": "Pro",
        "description": "For a growing clinic.",
        "price_monthly": "0.00",
        "price_yearly": None,
        "max_staff": 10,
        "max_patients": 5000,
        "sms_enabled": True,
        "followup_reminders": False,
        "inventory_enabled": True,
        "staff_alerts_enabled": True,
        "dashboard_level": "advanced",
        "reports_level": "revenue",
        "backup_frequency": "daily",
        "support_level": "email_phone",
    },
    {
        "slug": "premium",
        "name": "Premium",
        "description": "For a large or busy clinic.",
        "price_monthly": "0.00",
        "price_yearly": None,
        "max_staff": None,
        "max_patients": None,
        "sms_enabled": True,
        "followup_reminders": True,
        "inventory_enabled": True,
        "staff_alerts_enabled": True,
        "dashboard_level": "advanced",
        "reports_level": "full",
        "backup_frequency": "daily",
        "support_level": "priority",
    },
]


def seed(apps, schema_editor):
    Plan = apps.get_model("subscriptions", "Plan")
    for data in PLANS:
        slug = data["slug"]
        defaults = {key: value for key, value in data.items() if key != "slug"}
        Plan.objects.update_or_create(
            slug=slug,
            defaults={**defaults, "is_active": True},
        )


def unseed(apps, schema_editor):
    Plan = apps.get_model("subscriptions", "Plan")
    Plan.objects.filter(slug__in=[plan["slug"] for plan in PLANS]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("subscriptions", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed, unseed),
    ]
