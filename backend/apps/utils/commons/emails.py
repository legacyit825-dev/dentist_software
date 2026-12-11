"""Outbound email helpers."""

from django.conf import settings
from django.core.mail import send_mail


def send_email(subject, message, recipients, fail_silently=True):
    return send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        recipients,
        fail_silently=fail_silently,
    )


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
