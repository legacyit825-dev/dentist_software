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
