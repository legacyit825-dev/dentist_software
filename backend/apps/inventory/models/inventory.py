"""Inventory models: categories, items and stock transactions."""

from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import models, transaction

from apps.utils.models.base_model import ClinicScopedModel
from apps.utils.xlib.slugs import unique_slugify


class InventoryCategory(ClinicScopedModel):
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)

    class Meta:
        db_table = "inventory_categories"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "name"],
                name="uq_invcat_clinic_name",
            )
        ]

    def __str__(self):
        return self.name


class InventoryItem(ClinicScopedModel):
    slug = models.SlugField(max_length=150)
    category = models.ForeignKey(
        InventoryCategory,
        on_delete=models.PROTECT,
        related_name="items",
        null=True,
        blank=True,
    )
    name = models.CharField(max_length=200)
    sku = models.CharField(max_length=50, null=True, blank=True)
    unit = models.CharField(max_length=30, default="unit")
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    reorder_level = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    unit_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "inventory_items"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["clinic", "slug"],
                name="uq_invitems_clinic_slug",
            ),
            models.UniqueConstraint(
                fields=["clinic", "sku"],
                name="uq_invitems_clinic_sku",
            ),
        ]
        indexes = [
            models.Index(
                fields=["clinic", "is_active"],
                name="idx_invitems_active",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            unique_slugify(self, self.name, scope={"clinic": self.clinic})
        super().save(*args, **kwargs)

    @property
    def is_low_stock(self):
        return self.quantity <= self.reorder_level

    def __str__(self):
        return self.name


class StockTransaction(ClinicScopedModel):
    class Type(models.TextChoices):
        IN = "in", "Stock in"
        OUT = "out", "Stock out"
        ADJUSTMENT = "adjustment", "Adjustment"

    item = models.ForeignKey(
        InventoryItem,
        on_delete=models.PROTECT,
        related_name="transactions",
    )
    type = models.CharField(
        max_length=20,
        choices=Type.choices,
        default=Type.IN,
    )
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    unit_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
    )
    reference = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    performed_by = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="stock_transactions",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "stock_transactions"
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["item"], name="idx_stock_item"),
            models.Index(fields=["clinic", "type"], name="idx_stock_type"),
        ]

    def _delta(self):
        amount = Decimal(self.quantity)
        if self.type == self.Type.OUT:
            return -amount
        return amount

    def _apply_stock(self):
        if self.type in (self.Type.IN, self.Type.OUT) and self.quantity <= 0:
            raise ValidationError(
                {"quantity": "Quantity must be greater than zero."}
            )
        if self.quantity == 0:
            raise ValidationError(
                {"quantity": "Quantity cannot be zero."}
            )

        item = self.item
        new_quantity = item.quantity + self._delta()
        if new_quantity < 0:
            raise ValidationError(
                {"quantity": "This movement would make the stock negative."}
            )

        update_fields = ["quantity", "updated_at"]
        item.quantity = new_quantity
        if self.type == self.Type.IN and self.unit_cost is not None:
            item.unit_cost = self.unit_cost
            update_fields.append("unit_cost")
        item.save(update_fields=update_fields)

    def save(self, *args, **kwargs):
        if not self._state.adding:
            return super().save(*args, **kwargs)
        with transaction.atomic():
            self._apply_stock()
            return super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.get_type_display()} {self.quantity} {self.item}"
