"""Foundation models inherited by concrete models in the project."""

from django.db import models
from django.utils import timezone


class TimeStampedModel(models.Model):
    """Every table carries created_at / updated_at."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
        ordering = ["-created_at"]


class BaseModel(TimeStampedModel):
    """Numeric primary key used by every concrete table."""

    id = models.BigAutoField(primary_key=True)

    class Meta(TimeStampedModel.Meta):
        abstract = True


class SoftDeleteQuerySet(models.QuerySet):
    def alive(self):
        return self.filter(deleted_at__isnull=True)

    def dead(self):
        return self.filter(deleted_at__isnull=False)

    def delete(self):
        return super().update(deleted_at=timezone.now())

    def hard_delete(self):
        return super().delete()


class SoftDeleteManager(models.Manager.from_queryset(SoftDeleteQuerySet)):
    def get_queryset(self):
        return super().get_queryset().filter(deleted_at__isnull=True)


class SoftDeleteModel(BaseModel):
    """Base for tables that hide rows instead of erasing them."""

    deleted_at = models.DateTimeField(null=True, blank=True)

    objects = SoftDeleteManager()
    all_objects = models.Manager()

    class Meta(BaseModel.Meta):
        abstract = True

    @property
    def is_deleted(self):
        return self.deleted_at is not None

    def soft_delete(self, using=None):
        self.deleted_at = timezone.now()
        self.save(using=using, update_fields=["deleted_at", "updated_at"])

    def restore(self, using=None):
        self.deleted_at = None
        self.save(using=using, update_fields=["deleted_at", "updated_at"])

    def delete(self, using=None, keep_parents=False):
        self.soft_delete(using=using)


class ClinicScopedMixin(models.Model):
    """Adds the owning clinic to a tenant table."""

    clinic = models.ForeignKey(
        "clinics.Clinic",
        on_delete=models.PROTECT,
        related_name="+",
    )

    class Meta:
        abstract = True


class ClinicScopedModel(ClinicScopedMixin, BaseModel):
    """Tenant table without soft delete."""

    class Meta(BaseModel.Meta):
        abstract = True


class ClinicScopedSoftDeleteModel(ClinicScopedMixin, SoftDeleteModel):
    """Tenant table that hides rows with soft delete."""

    class Meta(SoftDeleteModel.Meta):
        abstract = True
