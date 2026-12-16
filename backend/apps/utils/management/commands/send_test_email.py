"""Send a test email using the configured backend."""

from django.conf import settings
from django.core.management.base import BaseCommand

from apps.utils.commons.emails import send_email


class Command(BaseCommand):
    help = "Send a test email to verify SMTP configuration."

    def add_arguments(self, parser):
        parser.add_argument("recipient", help="Destination email address.")

    def handle(self, *args, **options):
        recipient = options["recipient"]
        sent = send_email(
            "Dentist App SMTP test",
            (
                "This is a test message from Dentist App.\n\n"
                f"Backend: {settings.EMAIL_BACKEND}\n"
                f"Host: {settings.EMAIL_HOST or '(not set)'}\n"
            ),
            [recipient],
            fail_silently=False,
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Sent {sent} email(s) to {recipient}."
            )
        )
