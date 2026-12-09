"""Add permissions for the clinic price list (services)."""

from django.db import migrations

SERVICE_PERMISSIONS = [
    ("services-view", "View services", "services"),
    ("services-manage", "Manage services", "services"),
]

VIEW_ROLES = ["receptionist", "dentist", "clinic-admin"]
MANAGE_ROLES = ["clinic-admin"]


def seed(apps, schema_editor):
    Role = apps.get_model("users", "Role")
    Permission = apps.get_model("users", "Permission")
    RolePermission = apps.get_model("users", "RolePermission")

    permissions = {}
    for slug, name, module in SERVICE_PERMISSIONS:
        permission, _ = Permission.objects.update_or_create(
            slug=slug,
            defaults={"name": name, "module": module},
        )
        permissions[slug] = permission

    for role_slug in VIEW_ROLES:
        role = Role.objects.get(slug=role_slug)
        RolePermission.objects.get_or_create(
            role=role,
            permission=permissions["services-view"],
        )

    for role_slug in MANAGE_ROLES:
        role = Role.objects.get(slug=role_slug)
        RolePermission.objects.get_or_create(
            role=role,
            permission=permissions["services-manage"],
        )


def unseed(apps, schema_editor):
    Permission = apps.get_model("users", "Permission")
    RolePermission = apps.get_model("users", "RolePermission")

    slugs = [slug for slug, _, _ in SERVICE_PERMISSIONS]
    RolePermission.objects.filter(permission__slug__in=slugs).delete()
    Permission.objects.filter(slug__in=slugs).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0002_seed_roles_permissions"),
    ]

    operations = [
        migrations.RunPython(seed, unseed),
    ]
