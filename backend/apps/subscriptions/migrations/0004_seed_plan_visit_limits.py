"""Give each seeded plan a monthly clinical-visit quota."""

from django.db import migrations

LIMITS = {
    "basic": 100,
    "pro": 1000,
    "premium": None,
}


def seed(apps, schema_editor):
    Plan = apps.get_model("subscriptions", "Plan")
    for slug, limit in LIMITS.items():
        Plan.objects.filter(slug=slug).update(
            max_visits_per_month=limit
        )


def unseed(apps, schema_editor):
    Plan = apps.get_model("subscriptions", "Plan")
    Plan.objects.filter(slug__in=LIMITS).update(
        max_visits_per_month=None
    )


class Migration(migrations.Migration):
    dependencies = [
        ("subscriptions", "0003_plan_max_visits_per_month_alter_subscription_status"),
    ]

    operations = [
        migrations.RunPython(seed, unseed),
    ]
