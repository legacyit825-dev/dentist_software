"""Resolve a clinic's active plan and enforce its feature flags/limits."""

from django.db.models import Q
from django.utils import timezone

from apps.subscriptions.models import Subscription


def get_active_subscription(clinic, on_date=None):
    """Return the clinic's current active subscription, if any."""
    if clinic is None:
        return None
    on_date = on_date or timezone.localdate()
    return (
        Subscription.objects.filter(
            clinic=clinic,
            status__in=Subscription.ACTIVE_STATUSES,
        )
        .filter(Q(ends_on__isnull=True) | Q(ends_on__gte=on_date))
        .select_related("plan")
        .order_by("-starts_on", "-id")
        .first()
    )


def get_active_plan(clinic, on_date=None):
    """Return the plan behind the clinic's active subscription, if any."""
    subscription = get_active_subscription(clinic, on_date)
    return subscription.plan if subscription else None


def plan_allows(clinic, feature, on_date=None):
    """True when the clinic's plan enables ``feature`` (a boolean field)."""
    plan = get_active_plan(clinic, on_date)
    return bool(plan and getattr(plan, feature, False))


def plan_limit(clinic, limit, on_date=None):
    """Return a numeric plan limit (``None`` means unlimited, ``0`` no plan)."""
    plan = get_active_plan(clinic, on_date)
    if plan is None:
        return 0
    return getattr(plan, limit, None)


def within_limit(clinic, limit, current_count, on_date=None):
    """True when ``current_count`` is below the plan limit."""
    value = plan_limit(clinic, limit, on_date)
    if value is None:
        return True
    return current_count < value


def can_add_staff(clinic, on_date=None):
    """True when the clinic can reserve another staff seat."""
    from apps.users.models import Invitation, User

    count = User.objects.filter(
        clinic=clinic,
        is_active=True,
    ).count()
    count += Invitation.objects.filter(
        clinic=clinic,
        status=Invitation.Status.PENDING,
        expires_at__gt=timezone.now(),
    ).count()
    return within_limit(clinic, "max_staff", count, on_date)


def can_add_patient(clinic, on_date=None):
    """True when the clinic can add another active patient profile."""
    from apps.patients.models import Patient

    count = Patient.objects.filter(
        clinic=clinic,
        is_active=True,
    ).count()
    return within_limit(clinic, "max_patients", count, on_date)


def monthly_visit_count(clinic, on_date=None):
    """Number of clinical visits recorded in the current calendar month."""
    from apps.records.models import Visit

    on_date = on_date or timezone.localdate()
    return Visit.objects.filter(
        clinic=clinic,
        visit_date__year=on_date.year,
        visit_date__month=on_date.month,
    ).count()


def can_add_visit(clinic, on_date=None):
    """True when the clinic has clinical-record quota left this month.

    Clinics without an active subscription are not blocked here; visit quotas
    apply to plans that define a limit. ``None`` on the plan means unlimited.
    """
    plan = get_active_plan(clinic, on_date)
    if plan is None:
        return True
    limit = plan.max_visits_per_month
    if limit is None:
        return True
    return monthly_visit_count(clinic, on_date) < limit
