from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.clinics.models import Clinic
from apps.subscriptions.models import Plan, Subscription
from apps.subscriptions.services import (
    can_add_staff,
    get_active_plan,
    plan_allows,
    plan_limit,
    within_limit,
)
from apps.users.models import Role, User


class PlanSeedTests(TestCase):
    def test_plans_are_seeded(self):
        self.assertEqual(
            set(Plan.objects.values_list("slug", flat=True)),
            {"basic", "pro", "premium"},
        )

    def test_plan_flags_match_spec(self):
        basic = Plan.objects.get(slug="basic")
        self.assertEqual(basic.max_staff, 3)
        self.assertEqual(basic.max_patients, 1000)
        self.assertFalse(basic.sms_enabled)
        self.assertFalse(basic.inventory_enabled)
        self.assertEqual(basic.dashboard_level, "basic")
        self.assertEqual(basic.reports_level, "none")

        pro = Plan.objects.get(slug="pro")
        self.assertEqual(pro.max_staff, 10)
        self.assertTrue(pro.sms_enabled)
        self.assertTrue(pro.inventory_enabled)
        self.assertTrue(pro.staff_alerts_enabled)
        self.assertFalse(pro.followup_reminders)
        self.assertEqual(pro.reports_level, "revenue")

        premium = Plan.objects.get(slug="premium")
        self.assertIsNone(premium.max_staff)
        self.assertIsNone(premium.max_patients)
        self.assertTrue(premium.followup_reminders)
        self.assertEqual(premium.reports_level, "full")
        self.assertEqual(premium.support_level, "priority")


class PlanGatingTests(TestCase):
    def setUp(self):
        self.clinic = Clinic.objects.create(name="Gating Clinic")
        self.pro = Plan.objects.get(slug="pro")

    def _subscribe(self, plan, status=Subscription.Status.ACTIVE, starts_on=None, ends_on=None):
        return Subscription.objects.create(
            clinic=self.clinic,
            plan=plan,
            starts_on=starts_on or timezone.localdate(),
            ends_on=ends_on,
            status=status,
        )

    def test_no_subscription_denies_features(self):
        self.assertIsNone(get_active_plan(self.clinic))
        self.assertFalse(plan_allows(self.clinic, "sms_enabled"))
        self.assertEqual(plan_limit(self.clinic, "max_staff"), 0)
        self.assertFalse(within_limit(self.clinic, "max_staff", 0))

    def test_active_subscription_resolves_plan(self):
        self._subscribe(self.pro)
        self.assertEqual(get_active_plan(self.clinic), self.pro)
        self.assertTrue(plan_allows(self.clinic, "sms_enabled"))
        self.assertTrue(plan_allows(self.clinic, "inventory_enabled"))
        self.assertFalse(plan_allows(self.clinic, "followup_reminders"))
        self.assertEqual(plan_limit(self.clinic, "max_staff"), 10)

    def test_expired_subscription_ignored(self):
        self._subscribe(
            self.pro,
            starts_on=timezone.localdate() - timedelta(days=40),
            ends_on=timezone.localdate() - timedelta(days=10),
        )
        self.assertIsNone(get_active_plan(self.clinic))

    def test_cancelled_subscription_ignored(self):
        self._subscribe(self.pro, status=Subscription.Status.CANCELLED)
        self.assertIsNone(get_active_plan(self.clinic))

    def test_within_limit(self):
        self._subscribe(self.pro)
        self.assertTrue(within_limit(self.clinic, "max_staff", 9))
        self.assertFalse(within_limit(self.clinic, "max_staff", 10))

    def test_unlimited_plan(self):
        self._subscribe(Plan.objects.get(slug="premium"))
        self.assertTrue(within_limit(self.clinic, "max_staff", 100000))

    def test_can_add_staff_counts_users(self):
        self._subscribe(Plan.objects.get(slug="basic"))
        role = Role.objects.get(slug="receptionist")
        for index in range(3):
            User.objects.create_user(
                f"staff{index}@clinic.test",
                "pw",
                name=f"Staff {index}",
                clinic=self.clinic,
                role=role,
            )
        self.assertFalse(can_add_staff(self.clinic))
