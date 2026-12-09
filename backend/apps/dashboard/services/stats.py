"""Read-only aggregation helpers for the clinic dashboard."""

from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Count, F, Sum
from django.db.models.functions import TruncDate, TruncMonth
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework.exceptions import ValidationError

from apps.appointments.models import Appointment, QueueEntry
from apps.billing.models import Invoice, Payment
from apps.inventory.models import InventoryItem
from apps.notifications.models import Notification
from apps.patients.models import Patient
from apps.records.models import Visit
from apps.subscriptions.services.plans import get_active_plan

REPORTS_RANK = {"none": 0, "revenue": 1, "full": 2}


def _money(value):
    return f"{(value or Decimal('0')):.2f}"


def reports_level(clinic):
    plan = get_active_plan(clinic)
    return plan.reports_level if plan else "none"


def dashboard_level(clinic):
    plan = get_active_plan(clinic)
    return plan.dashboard_level if plan else "basic"


def reports_allowed(clinic, minimum="revenue"):
    current = REPORTS_RANK.get(reports_level(clinic), 0)
    return current >= REPORTS_RANK.get(minimum, 0)


def resolve_period(params):
    period = (params.get("period") or "daily").lower()
    if period not in ("daily", "monthly"):
        raise ValidationError({"period": "Use 'daily' or 'monthly'."})
    return period


def resolve_range(params, period):
    today = timezone.localdate()
    raw_from = params.get("from")
    raw_to = params.get("to")

    start = parse_date(raw_from) if raw_from else None
    end = parse_date(raw_to) if raw_to else None

    if raw_from and start is None:
        raise ValidationError({"from": "Invalid date."})
    if raw_to and end is None:
        raise ValidationError({"to": "Invalid date."})

    if end is None:
        end = today
    if start is None:
        if period == "monthly":
            index = end.year * 12 + end.month - 1 - 11
            start = date(index // 12, index % 12 + 1, 1)
        else:
            start = end - timedelta(days=29)

    if start > end:
        raise ValidationError({"from": "Start date must be on or before end date."})

    return start, end


def _sum_payments(clinic, start, end):
    value = Payment.objects.filter(
        clinic=clinic,
        status=Payment.Status.COMPLETED,
        paid_at__date__gte=start,
        paid_at__date__lte=end,
    ).aggregate(total=Sum("amount"))["total"]
    return _money(value)


def revenue_series(clinic, start, end, period):
    queryset = Payment.objects.filter(
        clinic=clinic,
        status=Payment.Status.COMPLETED,
        paid_at__date__gte=start,
        paid_at__date__lte=end,
    )
    if period == "monthly":
        queryset = queryset.annotate(bucket=TruncMonth("paid_at"))
    else:
        queryset = queryset.annotate(bucket=TruncDate("paid_at"))

    rows = list(
        queryset.values("bucket")
        .annotate(total=Sum("amount"))
        .order_by("bucket")
    )
    series = []
    total = Decimal("0")
    for row in rows:
        bucket = row["bucket"]
        label = (
            bucket.strftime("%Y-%m")
            if period == "monthly"
            else bucket.isoformat()
        )
        series.append({"period": label, "total": _money(row["total"])})
        total += row["total"]

    return {
        "period": period,
        "from": start.isoformat(),
        "to": end.isoformat(),
        "total": _money(total),
        "series": series,
    }


def appointment_overview(clinic):
    today = timezone.localdate()
    queryset = Appointment.objects.filter(
        clinic=clinic,
        starts_at__date=today,
    )

    by_status = {choice: 0 for choice, _ in Appointment.Status.choices}
    for row in queryset.values("status").annotate(count=Count("id")):
        by_status[row["status"]] = row["count"]

    by_dentist = [
        {
            "dentist": row["dentist_id"],
            "name": row["dentist__name"],
            "count": row["count"],
        }
        for row in queryset.values("dentist_id", "dentist__name")
        .annotate(count=Count("id"))
        .order_by("-count")
    ]

    active_statuses = [
        Appointment.Status.BOOKED,
        Appointment.Status.CONFIRMED,
        Appointment.Status.CHECKED_IN,
        Appointment.Status.IN_PROGRESS,
    ]
    upcoming = [
        {
            "id": appointment.pk,
            "patient": appointment.patient_id,
            "patient_name": appointment.patient.first_name,
            "dentist": appointment.dentist_id,
            "dentist_name": appointment.dentist.name,
            "starts_at": appointment.starts_at.isoformat(),
            "status": appointment.status,
        }
        for appointment in queryset.filter(status__in=active_statuses)
        .select_related("patient", "dentist")
        .order_by("starts_at")[:10]
    ]

    return {
        "date": today.isoformat(),
        "total": queryset.count(),
        "by_status": by_status,
        "by_dentist": by_dentist,
        "upcoming": upcoming,
    }


def patient_overview(clinic, start, end, period):
    total = Patient.objects.filter(clinic=clinic, is_active=True).count()

    queryset = Patient.objects.filter(
        clinic=clinic,
        created_at__date__gte=start,
        created_at__date__lte=end,
    )
    if period == "monthly":
        queryset = queryset.annotate(bucket=TruncMonth("created_at"))
    else:
        queryset = queryset.annotate(bucket=TruncDate("created_at"))

    series = []
    for row in (
        queryset.values("bucket")
        .annotate(count=Count("id"))
        .order_by("bucket")
    ):
        bucket = row["bucket"]
        label = (
            bucket.strftime("%Y-%m")
            if period == "monthly"
            else bucket.isoformat()
        )
        series.append({"period": label, "count": row["count"]})

    return {
        "period": period,
        "from": start.isoformat(),
        "to": end.isoformat(),
        "total": total,
        "series": series,
    }


def summary(clinic, user):
    today = timezone.localdate()
    appointments = Appointment.objects.filter(
        clinic=clinic,
        starts_at__date=today,
    )

    data = {
        "date": today.isoformat(),
        "plan": {
            "dashboard_level": dashboard_level(clinic),
            "reports_level": reports_level(clinic),
        },
        "appointments_today": appointments.count(),
        "appointments_completed_today": appointments.filter(
            status=Appointment.Status.COMPLETED
        ).count(),
        "patients_seen_today": Visit.objects.filter(
            clinic=clinic,
            visit_date=today,
        )
        .values("patient_id")
        .distinct()
        .count(),
        "total_active_patients": Patient.objects.filter(
            clinic=clinic,
            is_active=True,
        ).count(),
        "queue_waiting": QueueEntry.objects.filter(
            clinic=clinic,
            queue_date=today,
            status=QueueEntry.Status.WAITING,
        ).count(),
        "low_stock_items": InventoryItem.objects.filter(
            clinic=clinic,
            is_active=True,
            quantity__lte=F("reorder_level"),
        ).count(),
        "unread_notifications": Notification.objects.filter(
            user=user,
            is_read=False,
        ).count(),
    }

    if reports_allowed(clinic):
        outstanding = (
            Invoice.objects.filter(clinic=clinic)
            .exclude(
                status__in=[
                    Invoice.Status.DRAFT,
                    Invoice.Status.CANCELLED,
                    Invoice.Status.REFUNDED,
                ]
            )
            .filter(total__gt=F("paid_amount"))
            .aggregate(value=Sum(F("total") - F("paid_amount")))["value"]
        )
        data["revenue_today"] = _sum_payments(clinic, today, today)
        data["revenue_month"] = _sum_payments(
            clinic,
            today.replace(day=1),
            today,
        )
        data["outstanding_balance"] = _money(outstanding)
    else:
        data["revenue_today"] = None
        data["revenue_month"] = None
        data["outstanding_balance"] = None

    return data
