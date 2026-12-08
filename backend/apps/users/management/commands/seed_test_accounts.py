"""Development-only management command to seed Demo Dental Clinic and 3 role users."""

from django.conf import settings
from django.contrib.auth import authenticate
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.clinics.models import Clinic
from apps.users.models import Role, User

TEST_CLINIC_SLUG = "demo-dental-clinic"
TEST_CLINIC_NAME = "Demo Dental Clinic"
TEST_CLINIC_EMAIL = "admin@testclinic.com"

TEST_ACCOUNTS = [
    {
        "email": "admin@testclinic.com",
        "password": "Admin@12345",
        "name": "Demo Clinic Admin",
        "role_slug": "clinic-admin",
        "phone": "(555) 204-8801",
        "specialization": "",
        "license_number": "",
    },
    {
        "email": "dentist@testclinic.com",
        "password": "Dentist@12345",
        "name": "Dr. Demo Dentist",
        "role_slug": "dentist",
        "phone": "(555) 204-8802",
        "specialization": "General & Restorative Dentistry",
        "license_number": "DDS-DEV-1001",
    },
    {
        "email": "receptionist@testclinic.com",
        "password": "Receptionist@12345",
        "name": "Demo Receptionist",
        "role_slug": "receptionist",
        "phone": "(555) 204-8803",
        "specialization": "",
        "license_number": "",
    },
]


class Command(BaseCommand):
    help = (
        "DEVELOPMENT ONLY: Create Demo Dental Clinic and three test users "
        "(CLINIC_ADMIN, DENTIST, RECEPTIONIST) with verified passwords when DEBUG=True."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--remove",
            action="store_true",
            help="Remove the development test clinic and test accounts safely.",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError(
                "Refusing to run: seed_test_accounts is strictly restricted to DEBUG=True."
            )

        if options["remove"]:
            self._remove_test_data()
            return

        seeded_records = []

        with transaction.atomic():
            clinic = self._get_or_create_clinic()

            for spec in TEST_ACCOUNTS:
                try:
                    role = Role.objects.get(slug=spec["role_slug"], is_active=True)
                except Role.DoesNotExist as exc:
                    raise CommandError(
                        f"Required role '{spec['role_slug']}' not found. "
                        "Run 'python manage.py migrate' first."
                    ) from exc

                user, created = self._upsert_user(
                    spec=spec,
                    clinic=clinic,
                    role=role,
                )

                # Confirm hashed password storage and usable password status.
                user.refresh_from_db()
                if not user.has_usable_password() or user.password == spec["password"]:
                    raise CommandError(
                        f"Password hashing failed for development user {user.email}."
                    )

                seeded_records.append((spec, user, role, created))

        # Verify real Django authentication outside the transaction write block.
        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                f"Test clinic ready: {clinic.name} (id={clinic.pk}, slug={clinic.slug}, active={clinic.is_active})"
            )
        )
        self.stdout.write("Development test accounts & authentication verification:")

        for spec, user, role, created in seeded_records:
            authenticated_user = authenticate(
                email=spec["email"],
                password=spec["password"],
            )
            if (
                authenticated_user is None
                or authenticated_user.pk != user.pk
                or authenticated_user.clinic_id != clinic.pk
                or authenticated_user.role_id != role.pk
            ):
                raise CommandError(
                    f"Django authenticate() verification failed for {spec['email']}."
                )

            state_label = "CREATED" if created else "UPDATED"
            self.stdout.write(
                f"  - [{state_label}] {role.name} ({role.slug}) | "
                f"Email: {spec['email']} | Password: {spec['password']} | "
                f"usable_password={user.has_usable_password()} | "
                f"authenticate=PASS | clinic={clinic.slug}"
            )

        self.stdout.write("")
        self.stdout.write(
            "Cleanup command: python manage.py seed_test_accounts --remove"
        )

    def _get_or_create_clinic(self) -> Clinic:
        clinic = (
            Clinic.all_objects.filter(slug=TEST_CLINIC_SLUG).first()
            or Clinic.all_objects.filter(email=TEST_CLINIC_EMAIL).first()
        )
        if clinic is None:
            return Clinic.objects.create(
                slug=TEST_CLINIC_SLUG,
                name=TEST_CLINIC_NAME,
                email=TEST_CLINIC_EMAIL,
                phone="(555) 204-8800",
                address="100 Demo Dental Way, Suite 200",
                is_active=True,
            )

        clinic.name = TEST_CLINIC_NAME
        clinic.email = TEST_CLINIC_EMAIL
        clinic.is_active = True
        clinic.deleted_at = None
        clinic.save()
        return clinic

    def _upsert_user(self, *, spec, clinic: Clinic, role: Role):
        existing = User.all_objects.filter(email=spec["email"]).first()
        if existing is None:
            user = User.objects.create_user(
                email=spec["email"],
                password=spec["password"],
                name=spec["name"],
                clinic=clinic,
                role=role,
                phone=spec["phone"],
                specialization=spec["specialization"],
                license_number=spec["license_number"],
                is_active=True,
                is_staff=False,
                is_superuser=False,
            )
            return user, True

        existing.name = spec["name"]
        existing.clinic = clinic
        existing.role = role
        existing.phone = spec["phone"]
        existing.specialization = spec["specialization"]
        existing.license_number = spec["license_number"]
        existing.is_active = True
        existing.is_staff = False
        existing.is_superuser = False
        existing.deleted_at = None
        existing.set_password(spec["password"])
        existing.save()
        return existing, False

    def _remove_test_data(self):
        emails = [item["email"] for item in TEST_ACCOUNTS]
        with transaction.atomic():
            deleted_users, _ = User.all_objects.filter(email__in=emails).delete()
            deleted_clinics, _ = Clinic.all_objects.filter(
                slug=TEST_CLINIC_SLUG
            ).delete()
        self.stdout.write(
            self.style.WARNING(
                f"Removed {deleted_users} user object(s) and {deleted_clinics} test clinic object(s)."
            )
        )
