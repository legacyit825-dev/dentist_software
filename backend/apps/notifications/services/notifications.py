"""Helpers for creating notifications."""

from apps.notifications.models import Notification
from apps.utils.commons.emails import send_notification_email


def notify(
    user,
    *,
    title,
    message="",
    type=None,
    channel=None,
    clinic=None,
    send_email=False,
):
    """Create a notification and optionally email it to the user."""
    clinic = clinic or user.clinic
    if clinic is None:
        raise ValueError("Cannot notify a user without a clinic.")
    notification = Notification.objects.create(
        clinic=clinic,
        user=user,
        title=title,
        message=message,
        type=type or Notification.Type.SYSTEM,
        channel=channel or Notification.Channel.IN_APP,
    )
    if send_email or notification.channel == Notification.Channel.EMAIL:
        send_notification_email(notification)
    return notification


def notify_clinic_admins(
    clinic,
    *,
    title,
    message="",
    type=None,
    channel=None,
    extra_users=None,
    send_email=False,
):
    """Create a notification for every active clinic-admin in a clinic.

    ``extra_users`` adds additional recipients (for example the dentist
    assigned to an appointment) without creating duplicates.
    """
    from apps.users.models import User

    admins = User.objects.filter(
        clinic=clinic,
        role__slug="clinic-admin",
        is_active=True,
    )
    recipients = {user.pk: user for user in admins}
    for user in extra_users or []:
        if user is not None:
            recipients.setdefault(user.pk, user)

    return [
        notify(
            user,
            title=title,
            message=message,
            type=type,
            channel=channel,
            clinic=clinic,
            send_email=send_email,
        )
        for user in recipients.values()
    ]


def notify_low_stock(item, send_email=False):
    """Alert clinic admins that an inventory item is at/below reorder level."""
    return notify_clinic_admins(
        item.clinic,
        title=f"Low stock: {item.name}",
        message=(
            f"{item.name} is at {item.quantity} {item.unit} "
            f"(reorder level {item.reorder_level})."
        ),
        type=Notification.Type.LOW_STOCK,
        send_email=send_email,
    )
