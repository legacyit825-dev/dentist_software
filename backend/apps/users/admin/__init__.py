"""Admin registrations for the users app."""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from apps.users.models import (
    Invitation,
    Permission,
    Role,
    RolePermission,
    User,
    UserPermissionOverride,
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ("email",)
    list_display = (
        "email",
        "name",
        "clinic",
        "role",
        "is_active",
        "is_staff",
        "is_platform_admin",
    )
    list_filter = (
        "is_active",
        "is_staff",
        "is_superuser",
        "is_platform_admin",
        "clinic",
        "role",
    )
    search_fields = ("email", "name", "phone")
    readonly_fields = (
        "google_sub",
        "created_at",
        "updated_at",
        "deleted_at",
        "last_login",
    )
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        (
            "Profile",
            {
                "fields": (
                    "name",
                    "slug",
                    "profile_picture",
                    "clinic",
                    "role",
                    "phone",
                    "specialization",
                    "license_number",
                    "google_sub",
                )
            },
        ),
        (
            "Permissions",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "is_platform_admin",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Dates", {"fields": ("last_login", "created_at", "updated_at", "deleted_at")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "name",
                    "clinic",
                    "role",
                    "password1",
                    "password2",
                ),
            },
        ),
    )


@admin.register(Role)
class RoleAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active")
    search_fields = ("name", "slug")


@admin.register(Permission)
class PermissionAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "module")
    list_filter = ("module",)
    search_fields = ("name", "slug")


@admin.register(RolePermission)
class RolePermissionAdmin(admin.ModelAdmin):
    list_display = ("role", "permission")
    list_filter = ("role",)


@admin.register(Invitation)
class InvitationAdmin(admin.ModelAdmin):
    list_display = ("email", "clinic", "role", "status", "expires_at")
    list_filter = ("status", "clinic", "role")
    search_fields = ("email", "name")
    readonly_fields = (
        "token",
        "accepted_at",
        "accepted_by",
        "created_at",
        "updated_at",
    )


@admin.register(UserPermissionOverride)
class UserPermissionOverrideAdmin(admin.ModelAdmin):
    list_display = ("user", "permission", "effect")
    list_filter = ("effect", "permission__module")
    search_fields = ("user__email", "permission__slug")
