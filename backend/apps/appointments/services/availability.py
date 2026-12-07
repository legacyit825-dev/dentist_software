"""Detect double-booked dentists."""

from apps.appointments.models import Appointment

BLOCKING_STATUSES = [
    Appointment.Status.BOOKED,
    Appointment.Status.CONFIRMED,
    Appointment.Status.CHECKED_IN,
    Appointment.Status.IN_PROGRESS,
]


def find_conflicts(dentist, starts_at, ends_at, exclude_pk=None):
    queryset = Appointment.objects.filter(
        dentist=dentist,
        status__in=BLOCKING_STATUSES,
        starts_at__lt=ends_at,
        ends_at__gt=starts_at,
    )
    if exclude_pk is not None:
        queryset = queryset.exclude(pk=exclude_pk)
    return queryset


def has_conflict(dentist, starts_at, ends_at, exclude_pk=None):
    return find_conflicts(dentist, starts_at, ends_at, exclude_pk).exists()
