"""Staff user model: email login, scoped to a clinic."""

import os
import uuid

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.db import models

from apps.utils.models.base_model import SoftDeleteModel
from apps.utils.xlib.slugs import unique_slugify

ALLOWED_PROFILE_PICTURE_EXTENSIONS = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


def profile_picture_upload_to(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_PROFILE_PICTURE_EXTENSIONS:
        ext = ""
    return f"users/profile-pictures/{uuid.uuid4().hex}{ext}"


class UserManager(BaseUserManager):
    use_in_migrations = True

    def get_queryset(self):
        return super().get_queryset().filter(deleted_at__isnull=True)

    def _create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError("Users must have an email address.")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")
        return self._create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin, SoftDeleteModel):
    clinic = models.ForeignKey(
        "clinics.Clinic",
        on_delete=models.PROTECT,
        related_name="users",
        null=True,
        blank=True,
    )
    role = models.ForeignKey(
        "users.Role",
        on_delete=models.PROTECT,
        related_name="users",
        null=True,
        blank=True,
    )
    slug = models.SlugField(max_length=150)
    name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    profile_picture = models.FileField(
        upload_to=profile_picture_upload_to,
        max_length=255,
        blank=True,
    )
    phone = models.CharField(max_length=30, blank=True)
    specialization = models.CharField(max_length=150, blank=True)
    license_number = models.CharField(max_length=100, blank=True)
    last_login = models.DateTimeField(null=True, blank=True, db_column="last_login_at")
    is_active = models.BooleanField(default=True)
    is_platform_admin = models.BooleanField(default=False)
    is_staff = models.BooleanField(default=False)
    google_sub = models.CharField(
        max_length=255,
        unique=True,
        null=True,
        blank=True,
    )

    objects = UserManager()
    all_objects = models.Manager()

    USERNAME_FIELD = "email"
    EMAIL_FIELD = "email"
    REQUIRED_FIELDS = ["name"]

    class Meta(SoftDeleteModel.Meta):
        db_table = "users"
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_users_clinic_slug",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            scope = {"clinic": self.clinic} if self.clinic_id else None
            unique_slugify(self, self.name or self.email, scope=scope)
        super().save(*args, **kwargs)

    def permission_slugs(self):
        cache = getattr(self, "_permission_slugs_cache", None)
        if cache is not None:
            return cache

        from apps.users.models.roles import Permission, RolePermission

        if self.is_superuser:
            slugs = set(Permission.objects.values_list("slug", flat=True))
        elif self.role_id:
            slugs = set(
                RolePermission.objects.filter(
                    role_id=self.role_id,
                ).values_list("permission__slug", flat=True)
            )
        else:
            slugs = set()

        for override in self.permission_overrides.select_related("permission"):
            if override.effect == "allow":
                slugs.add(override.permission.slug)
            else:
                slugs.discard(override.permission.slug)

        self._permission_slugs_cache = slugs
        return slugs

    def has_clinic_permission(self, slug):
        if self.is_superuser:
            return True
        return slug in self.permission_slugs()

    def __str__(self):
        return self.email
