from decimal import Decimal

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.inventory.models import InventoryItem, StockTransaction
from apps.notifications.models import Notification
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Role, User


class InventoryApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.staff = User.objects.create_user(
            "stock@alpha.test",
            "pw",
            name="Store Keeper",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        Subscription.objects.create(
            clinic=self.clinic,
            plan=Plan.objects.get(slug="pro"),
            starts_on=timezone.localdate(),
        )
        self.client.force_authenticate(user=self.staff)

    def _create_item(self, **overrides):
        payload = {
            "name": "Nitrile Gloves",
            "sku": "GLV-01",
            "unit": "box",
            "reorder_level": "5.00",
            "unit_cost": "12.50",
        }
        payload.update(overrides)
        return self.client.post("/v1/inventory/items/", payload, format="json")

    def _transact(self, item, type_, quantity, **extra):
        payload = {"item": item.pk, "type": type_, "quantity": quantity}
        payload.update(extra)
        return self.client.post(
            "/v1/inventory/transactions/",
            payload,
            format="json",
        )

    def test_create_category_and_reject_duplicate(self):
        first = self.client.post(
            "/v1/inventory/categories/",
            {"name": "Consumables"},
            format="json",
        )
        self.assertEqual(first.status_code, 201)

        duplicate = self.client.post(
            "/v1/inventory/categories/",
            {"name": "Consumables"},
            format="json",
        )
        self.assertEqual(duplicate.status_code, 400)

    def test_create_item_defaults(self):
        response = self._create_item()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["quantity"], "0.00")
        self.assertEqual(response.data["slug"], "nitrile-gloves")
        self.assertTrue(response.data["is_low_stock"])

    def test_stock_in_and_out_updates_quantity(self):
        self._create_item()
        item = InventoryItem.objects.get()

        stock_in = self._transact(item, "in", "10.00")
        self.assertEqual(stock_in.status_code, 201)
        item.refresh_from_db()
        self.assertEqual(item.quantity, Decimal("10.00"))
        self.assertEqual(item.transactions.count(), 1)

        stock_out = self._transact(item, "out", "3.00")
        self.assertEqual(stock_out.status_code, 201)
        item.refresh_from_db()
        self.assertEqual(item.quantity, Decimal("7.00"))

    def test_stock_out_cannot_go_negative(self):
        self._create_item()
        item = InventoryItem.objects.get()

        response = self._transact(item, "out", "100.00")
        self.assertEqual(response.status_code, 400)
        item.refresh_from_db()
        self.assertEqual(item.quantity, Decimal("0.00"))

    def test_adjustment_allows_signed_quantity(self):
        self._create_item()
        item = InventoryItem.objects.get()
        self._transact(item, "in", "10.00")

        response = self._transact(item, "adjustment", "-2.00")
        self.assertEqual(response.status_code, 201)
        item.refresh_from_db()
        self.assertEqual(item.quantity, Decimal("8.00"))

    def test_quantity_is_read_only(self):
        self._create_item()
        item = InventoryItem.objects.get()

        response = self.client.patch(
            f"/v1/inventory/items/{item.pk}/",
            {"quantity": "999.00"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        item.refresh_from_db()
        self.assertEqual(item.quantity, Decimal("0.00"))

    def test_low_stock_endpoint(self):
        self._create_item(name="Gloves", reorder_level="5.00")
        gloves = InventoryItem.objects.get(name="Gloves")
        self._transact(gloves, "in", "5.00")

        self._create_item(name="Masks", sku="MSK-01", reorder_level="5.00")
        masks = InventoryItem.objects.get(name="Masks")
        self._transact(masks, "in", "10.00")

        response = self.client.get("/v1/inventory/items/low-stock/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["name"], "Gloves")

    def test_sku_unique_per_clinic(self):
        self._create_item()
        duplicate = self._create_item(name="Other gloves", sku="GLV-01")
        self.assertEqual(duplicate.status_code, 400)

    def test_inventory_is_clinic_scoped(self):
        self._create_item()
        other_clinic = Clinic.objects.create(name="Beta Dental")
        outsider = User.objects.create_user(
            "stock@beta.test",
            "pw",
            name="Other",
            clinic=other_clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        Subscription.objects.create(
            clinic=other_clinic,
            plan=Plan.objects.get(slug="pro"),
            starts_on=timezone.localdate(),
        )
        self.client.force_authenticate(user=outsider)

        response = self.client.get("/v1/inventory/items/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)

    def test_crossing_reorder_level_notifies_admins_once(self):
        item = InventoryItem.objects.create(
            clinic=self.clinic,
            name="Gloves",
            quantity=Decimal("10.00"),
            reorder_level=Decimal("5.00"),
        )

        response = self._transact(item, "out", "6.00")
        self.assertEqual(response.status_code, 201)
        notifications = Notification.objects.filter(
            type=Notification.Type.LOW_STOCK
        )
        self.assertEqual(notifications.count(), 1)
        self.assertEqual(notifications.get().user, self.staff)

        second = self._transact(item, "out", "1.00")
        self.assertEqual(second.status_code, 201)
        self.assertEqual(
            Notification.objects.filter(
                type=Notification.Type.LOW_STOCK
            ).count(),
            1,
        )

    def test_inventory_requires_plan_feature(self):
        Subscription.objects.filter(clinic=self.clinic).update(
            plan=Plan.objects.get(slug="basic")
        )
        response = self.client.get("/v1/inventory/items/")
        self.assertEqual(response.status_code, 403)
        self.assertIn("plan", response.data["detail"].lower())
