"""Create a clinic and its first clinic-admin account."""

from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.clinics.models import Clinic
from apps.subscriptions.models import Plan, Subscription
from apps.users.models import Role, User


def trial_plan_and_role():
    plan = Plan.objects.filter(slug="basic", is_active=True).first()
    if plan is None:
        raise ValidationError(
            {"detail": "The basic trial plan is not available."}
        )
    try:
        role = Role.objects.get(slug="clinic-admin")
    except Role.DoesNotExist as exc:
        raise ValidationError(
            {"detail": "The clinic admin role is not configured."}
        ) from exc
    return plan, role


def create_clinic_owner(
    *,
    email,
    name,
    clinic_name,
    clinic_phone="",
    clinic_address="",
    password=None,
    google_sub=None,
):
    """Create a clinic, its owner and a Basic trial subscription."""
    plan, role = trial_plan_and_role()
    with transaction.atomic():
        clinic = Clinic.objects.create(
            name=clinic_name,
            phone=clinic_phone,
            address=clinic_address,
            email=email,
        )
        user = User(
            email=email,
            name=name,
            clinic=clinic,
            role=role,
        )
        if google_sub:
            user.google_sub = google_sub
            user.set_unusable_password()
        else:
            user.set_password(password)
        user.save()

        today = timezone.localdate()
        subscription = Subscription.objects.create(
            clinic=clinic,
            plan=plan,
            billing_cycle=Subscription.BillingCycle.MONTHLY,
            price_paid=0,
            starts_on=today,
            ends_on=today + timedelta(days=settings.FREE_TRIAL_DAYS),
            status=Subscription.Status.TRIALING,
        )
    return user, clinic, subscription
