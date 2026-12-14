from django.test import TestCase
from rest_framework.test import APIClient

from apps.clinics.models import Clinic
from apps.inventory.models import InventoryItem
from apps.notifications.models import Notification
from apps.notifications.services.notifications import (
    notify,
    notify_clinic_admins,
    notify_low_stock,
)
from apps.users.models import Role, User


class NotificationApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.clinic = Clinic.objects.create(name="Alpha Dental")
        self.admin = User.objects.create_user(
            "admin@alpha.test",
            "pw",
            name="Clinic Admin",
            clinic=self.clinic,
            role=Role.objects.get(slug="clinic-admin"),
        )
        self.receptionist = User.objects.create_user(
            "front@alpha.test",
            "pw",
            name="Front Desk",
            clinic=self.clinic,
            role=Role.objects.get(slug="receptionist"),
        )

    def test_notify_uses_user_clinic(self):
        notification = notify(self.admin, title="Hello")
        self.assertEqual(notification.clinic, self.clinic)
        self.assertEqual(notification.channel, "in_app")
        self.assertEqual(notification.type, "system")

    def test_users_only_see_their_own_notifications(self):
        notify(self.admin, title="For admin")
        notify(self.receptionist, title="For reception")

        self.client.force_authenticate(user=self.admin)
        response = self.client.get("/v1/notifications/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["title"], "For admin")

    def test_unread_count_and_mark_read(self):
        notify(self.admin, title="One")
        notify(self.admin, title="Two")
        self.client.force_authenticate(user=self.admin)

        unread = self.client.get("/v1/notifications/unread-count/")
        self.assertEqual(unread.data["unread"], 2)

        notification = Notification.objects.first()
        read = self.client.post(
            f"/v1/notifications/{notification.pk}/read/",
            format="json",
        )
        self.assertEqual(read.status_code, 200)
        self.assertTrue(read.data["is_read"])
        self.assertIsNotNone(read.data["read_at"])

        unread = self.client.get("/v1/notifications/unread-count/")
        self.assertEqual(unread.data["unread"], 1)

    def test_read_all(self):
        notify(self.admin, title="One")
        notify(self.admin, title="Two")
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/v1/notifications/read-all/",
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["updated"], 2)
        self.assertEqual(
            Notification.objects.filter(is_read=False).count(),
            0,
        )

    def test_filter_by_read_state(self):
        first = notify(self.admin, title="One")
        notify(self.admin, title="Two")
        first.mark_read()
        self.client.force_authenticate(user=self.admin)

        unread = self.client.get("/v1/notifications/?is_read=false")
        self.assertEqual(unread.data["count"], 1)
        self.assertEqual(unread.data["results"][0]["title"], "Two")

    def test_notify_clinic_admins_targets_admins_only(self):
        created = notify_clinic_admins(self.clinic, title="Staff alert")
        self.assertEqual(len(created), 1)
        self.assertEqual(Notification.objects.get().user, self.admin)

    def test_notify_clinic_admins_dedupes_extra_users(self):
        created = notify_clinic_admins(
            self.clinic,
            title="Staff alert",
            extra_users=[self.admin, self.receptionist],
        )
        self.assertEqual(len(created), 2)
        self.assertEqual(
            set(Notification.objects.values_list("user_id", flat=True)),
            {self.admin.pk, self.receptionist.pk},
        )

    def test_notify_low_stock(self):
        item = InventoryItem.objects.create(
            clinic=self.clinic,
            name="Gloves",
            quantity=0,
            reorder_level=5,
        )
        notify_low_stock(item)
        notification = Notification.objects.get()
        self.assertEqual(notification.type, "low_stock")
        self.assertEqual(notification.user, self.admin)
