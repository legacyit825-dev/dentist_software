"""Create or promote a platform administrator account."""

from getpass import getpass

from django.core.management.base import BaseCommand, CommandError

from apps.users.models import User


class Command(BaseCommand):
    help = "Create a platform admin account (no clinic, separate login)."

    def add_arguments(self, parser):
        parser.add_argument("email", help="Platform admin email.")
        parser.add_argument("--name", default="Platform Admin")
        parser.add_argument(
            "--password",
            help="Password. Omit to be prompted securely.",
        )

    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        password = options["password"]

        user = User.all_objects.filter(email__iexact=email).first()
        if user is None and not password:
            password = getpass("Password: ")
            confirmation = getpass("Password again: ")
            if password != confirmation:
                raise CommandError("Passwords do not match.")
        if user is None and not password:
            raise CommandError("A password is required for a new account.")

        if user is None:
            user = User.objects.create_user(
                email,
                password,
                name=options["name"],
            )
            created = True
        else:
            created = False
            user.email = email
            user.name = options["name"]
            user.is_active = True
            user.deleted_at = None
            if password:
                user.set_password(password)

        user.clinic = None
        user.role = None
        user.is_platform_admin = True
        user.save()

        action = "Created" if created else "Updated"
        self.stdout.write(
            self.style.SUCCESS(f"{action} platform admin: {user.email}")
        )
