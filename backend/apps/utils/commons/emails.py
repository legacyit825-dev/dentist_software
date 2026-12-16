"""Outbound email helpers."""

import logging

from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def send_email(subject, message, recipients, fail_silently=True):
    recipients = [email for email in recipients if email]
    if not recipients:
        return 0
    try:
        return send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            recipients,
            fail_silently=fail_silently,
        )
    except Exception:
        logger.exception("Failed to send email: %s", subject)
        if fail_silently:
            return 0
        raise


def send_password_reset_email(user, reset_url):
    minutes = max(1, settings.PASSWORD_RESET_TIMEOUT // 60)
    message = (
        f"Hi {user.name or user.email},\n\n"
        "We received a request to reset your Dentist App password.\n\n"
        f"Reset it here: {reset_url}\n\n"
        f"This link expires in {minutes} minutes. "
        "If you did not request this, you can ignore this email.\n"
    )
    return send_email(
        "Reset your Dentist App password",
        message,
        [user.email],
    )


def send_welcome_email(user, trial_ends_on):
    message = (
        f"Hi {user.name or user.email},\n\n"
        "Your clinic account is ready. "
        f"Your free Basic trial runs until {trial_ends_on}.\n\n"
        "Sign in to complete your clinic profile and invite your team.\n"
    )
    return send_email(
        "Welcome to Dentist App",
        message,
        [user.email],
    )


def send_invitation_email(invitation):
    url = f"{settings.FRONTEND_URL}/accept-invite?token={invitation.token}"
    message = (
        f"Hi {invitation.name or invitation.email},\n\n"
        f"You have been invited to join {invitation.clinic.name} "
        f"as {invitation.role.name}.\n\n"
        f"Accept the invitation here: {url}\n\n"
        "If you were not expecting this, you can ignore this email.\n"
    )
    return send_email(
        f"Invitation to {invitation.clinic.name}",
        message,
        [invitation.email],
    )


def send_notification_email(notification):
    """Email a notification record to its recipient."""
    user = notification.user
    clinic = notification.clinic
    subject = f"[{clinic.name}] {notification.title}"
    message = (
        f"Hi {user.name or user.email},\n\n"
        f"{notification.title}\n\n"
        f"{notification.message}\n\n"
        f"Open Dentist App: {settings.FRONTEND_URL}\n"
    )
    return send_email(
        subject,
        message,
        [user.email],
    )
