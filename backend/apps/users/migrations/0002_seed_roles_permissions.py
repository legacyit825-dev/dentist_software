"""Seed the three clinic roles and their permissions."""

from django.db import migrations

ROLES = [
    (
        "receptionist",
        "Receptionist",
        "Front desk: patients, appointments, queue, billing.",
    ),
    (
        "dentist",
        "Dentist",
        "Clinical: patient history, dental chart, treatments, prescriptions.",
    ),
    (
        "clinic-admin",
        "Clinic Admin",
        "Full clinic management: staff, settings, services and reports.",
    ),
]

PERMISSIONS = [
    ("patients-view", "View patients", "patients"),
    ("patients-manage", "Manage patients", "patients"),
    ("appointments-view", "View appointments", "appointments"),
    ("appointments-manage", "Manage appointments", "appointments"),
    ("records-view", "View dental records", "records"),
    ("records-manage", "Manage dental records", "records"),
    ("treatments-view", "View treatments", "treatments"),
    ("treatments-manage", "Manage treatments", "treatments"),
    ("billing-view", "View billing", "billing"),
    ("billing-manage", "Manage billing", "billing"),
    ("inventory-view", "View inventory", "inventory"),
    ("inventory-manage", "Manage inventory", "inventory"),
    ("dashboard-view", "View dashboard", "dashboard"),
    ("reports-view", "View reports", "reports"),
    ("staff-view", "View staff", "staff"),
    ("staff-manage", "Manage staff", "staff"),
    ("settings-view", "View settings", "settings"),
    ("settings-manage", "Manage settings", "settings"),
    ("notifications-view", "View notifications", "notifications"),
]

ROLE_PERMISSIONS = {
    "receptionist": [
        "patients-view",
        "patients-manage",
        "appointments-view",
        "appointments-manage",
        "billing-view",
        "billing-manage",
        "dashboard-view",
        "notifications-view",
    ],
    "dentist": [
        "patients-view",
        "appointments-view",
        "records-view",
        "records-manage",
        "treatments-view",
        "treatments-manage",
        "notifications-view",
    ],
    "clinic-admin": [slug for slug, _, _ in PERMISSIONS],
}


def seed(apps, schema_editor):
    Role = apps.get_model("users", "Role")
    Permission = apps.get_model("users", "Permission")
    RolePermission = apps.get_model("users", "RolePermission")

    roles = {}
    for slug, name, description in ROLES:
        role, _ = Role.objects.update_or_create(
            slug=slug,
            defaults={"name": name, "description": description, "is_active": True},
        )
        roles[slug] = role

    permissions = {}
    for slug, name, module in PERMISSIONS:
        permission, _ = Permission.objects.update_or_create(
            slug=slug,
            defaults={"name": name, "module": module},
        )
        permissions[slug] = permission

    for role_slug, permission_slugs in ROLE_PERMISSIONS.items():
        for permission_slug in permission_slugs:
            RolePermission.objects.get_or_create(
                role=roles[role_slug],
                permission=permissions[permission_slug],
            )


def unseed(apps, schema_editor):
    Role = apps.get_model("users", "Role")
    Permission = apps.get_model("users", "Permission")
    RolePermission = apps.get_model("users", "RolePermission")

    role_slugs = [slug for slug, _, _ in ROLES]
    permission_slugs = [slug for slug, _, _ in PERMISSIONS]

    RolePermission.objects.filter(role__slug__in=role_slugs).delete()
    Role.objects.filter(slug__in=role_slugs).delete()
    Permission.objects.filter(slug__in=permission_slugs).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed, unseed),
    ]
