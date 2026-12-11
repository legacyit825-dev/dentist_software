"""Add permissions for the clinic profile and subscription views."""

from django.db import migrations

CLINIC_PERMISSIONS = [
    ("clinic-view", "View clinic profile", "clinic"),
    ("clinic-manage", "Manage clinic profile", "clinic"),
]

VIEW_ROLES = ["receptionist", "dentist", "clinic-admin"]
MANAGE_ROLES = ["clinic-admin"]


def seed(apps, schema_editor):
    Role = apps.get_model("users", "Role")
    Permission = apps.get_model("users", "Permission")
    RolePermission = apps.get_model("users", "RolePermission")

    permissions = {}
    for slug, name, module in CLINIC_PERMISSIONS:
        permission, _ = Permission.objects.update_or_create(
            slug=slug,
            defaults={"name": name, "module": module},
        )
        permissions[slug] = permission

    for role_slug in VIEW_ROLES:
        RolePermission.objects.get_or_create(
            role=Role.objects.get(slug=role_slug),
            permission=permissions["clinic-view"],
        )

    for role_slug in MANAGE_ROLES:
        RolePermission.objects.get_or_create(
            role=Role.objects.get(slug=role_slug),
            permission=permissions["clinic-manage"],
        )


def unseed(apps, schema_editor):
    Permission = apps.get_model("users", "Permission")
    RolePermission = apps.get_model("users", "RolePermission")

    slugs = [slug for slug, _, _ in CLINIC_PERMISSIONS]
    RolePermission.objects.filter(permission__slug__in=slugs).delete()
    Permission.objects.filter(slug__in=slugs).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0003_add_service_permissions"),
    ]

    operations = [
        migrations.RunPython(seed, unseed),
    ]
