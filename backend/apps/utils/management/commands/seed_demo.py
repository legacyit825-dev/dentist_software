"""Create an idempotent demo clinic with enough data to exercise the API."""

from datetime import datetime, time, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.appointments.models import Appointment, QueueEntry
from apps.billing.models import Invoice, InvoiceItem, Payment
from apps.clinics.models import Clinic
from apps.inventory.models import InventoryCategory, InventoryItem
from apps.patients.models import Patient
from apps.records.models import Prescription, PrescriptionItem, ToothRecord, Visit
from apps.services.models import Service
from apps.subscriptions.models import Plan, Subscription
from apps.treatments.models import Treatment
from apps.users.models import Role, User

DEMO_PASSWORD = "DemoPass123!"
DEMO_SLUG = "demo-clinic"
DEMO_PLATFORM_NAME = "Platform Admin"


def _at(day, hour, minute=0):
    naive = datetime.combine(day, time(hour, minute))
    return timezone.make_aware(naive, timezone.get_current_timezone())


class Command(BaseCommand):
    help = "Seed a demo clinic, staff, patients and sample clinical data."

    def add_arguments(self, parser):
        parser.add_argument(
            "--clinic-name",
            default="Demo Dental Clinic",
            help="Name for the demo clinic.",
        )
        parser.add_argument(
            "--password",
            default=DEMO_PASSWORD,
            help="Password for all demo users.",
        )
        parser.add_argument(
            "--email-domain",
            default="demo.local",
            help="Domain used for demo user emails.",
        )

    def handle(self, *args, **options):
        domain = options["email_domain"].strip().lower().lstrip("@")
        password = options["password"]
        today = timezone.localdate()
        tomorrow = today + timedelta(days=1)
        yesterday = today - timedelta(days=1)

        with transaction.atomic():
            clinic = self._clinic(options["clinic_name"])
            plan = self._plan()
            subscription = self._subscription(clinic, plan, today)
            users = self._users(clinic, domain, password)
            platform_admin = self._platform_admin(domain, password)
            services = self._services(clinic)
            patients = self._patients(clinic)
            appointments = self._appointments(
                clinic,
                users,
                services,
                patients,
                today,
                tomorrow,
                yesterday,
            )
            self._queue(clinic, patients["liam"], today)
            self._inventory(clinic)
            visit = self._clinical(
                clinic,
                users,
                services,
                patients,
                appointments,
                today,
            )
            self._billing(
                clinic,
                users,
                patients,
                visit,
                services,
                today,
            )

        self.stdout.write(
            self.style.SUCCESS(f"Demo data ready for {clinic.name}.")
        )
        self.stdout.write(
            f"  Subscription: {subscription.plan.name} "
            f"({subscription.status})"
        )
        for label, user in users.items():
            self.stdout.write(
                f"  {label}: {user.email} / {password}"
            )
        self.stdout.write(
            f"  platform: {platform_admin.email} / {password} "
            "(login at /v1/platform/auth/login/)"
        )
        self.stdout.write(
            "  Data: 4 services, 5 patients, 5 appointments, "
            "inventory, visit, treatment, prescription and invoice/payment."
        )

    def _clinic(self, name):
        clinic, _ = Clinic.all_objects.get_or_create(
            slug=DEMO_SLUG,
            defaults={"name": name},
        )
        clinic.name = name
        clinic.is_active = True
        clinic.deleted_at = None
        clinic.save(
            update_fields=["name", "is_active", "deleted_at", "updated_at"]
        )
        return clinic

    def _plan(self):
        plan = (
            Plan.objects.filter(slug="pro", is_active=True).first()
            or Plan.objects.filter(is_active=True).order_by("-id").first()
        )
        if plan is None:
            raise CommandError(
                "No active plan found. Run migrations before seeding."
            )
        return plan

    def _subscription(self, clinic, plan, today):
        subscription = (
            Subscription.objects.filter(
                clinic=clinic,
                status=Subscription.Status.ACTIVE,
            )
            .order_by("-id")
            .first()
        )
        defaults = {
            "plan": plan,
            "billing_cycle": Subscription.BillingCycle.MONTHLY,
            "price_paid": plan.price_monthly,
            "starts_on": today,
            "ends_on": today + timedelta(days=365),
            "status": Subscription.Status.ACTIVE,
        }
        if subscription is None:
            return Subscription.objects.create(clinic=clinic, **defaults)
        for field, value in defaults.items():
            setattr(subscription, field, value)
        subscription.save()
        return subscription

    def _users(self, clinic, domain, password):
        roles = {
            slug: Role.objects.get(slug=slug)
            for slug in ("clinic-admin", "dentist", "receptionist")
        }
        specs = {
            "admin": (
                f"admin@{domain}",
                "Demo Admin",
                roles["clinic-admin"],
                "Clinic manager",
            ),
            "dentist": (
                f"dentist@{domain}",
                "Dr. Maya Dentist",
                roles["dentist"],
                "General dentistry",
            ),
            "receptionist": (
                f"reception@{domain}",
                "Rita Reception",
                roles["receptionist"],
                "",
            ),
        }
        users = {}
        for key, (email, name, role, specialization) in specs.items():
            user, _ = User.all_objects.update_or_create(
                email=email,
                defaults={
                    "name": name,
                    "clinic": clinic,
                    "role": role,
                    "specialization": specialization,
                    "is_active": True,
                    "is_staff": False,
                    "is_superuser": False,
                    "is_platform_admin": False,
                    "deleted_at": None,
                },
            )
            user.set_password(password)
            user.save(update_fields=["password", "updated_at"])
            users[key] = user
        return users

    def _platform_admin(self, domain, password):
        user, _ = User.all_objects.update_or_create(
            email=f"platform@{domain}",
            defaults={
                "name": DEMO_PLATFORM_NAME,
                "clinic": None,
                "role": None,
                "specialization": "",
                "is_active": True,
                "is_staff": False,
                "is_superuser": False,
                "is_platform_admin": True,
                "deleted_at": None,
            },
        )
        user.set_password(password)
        user.save(update_fields=["password", "updated_at"])
        return user

    def _services(self, clinic):
        specs = {
            "checkup": ("Check-up", "Routine dental examination.", "35.00", 30),
            "cleaning": ("Cleaning", "Scaling and polishing.", "60.00", 45),
            "filling": ("Filling", "Composite restoration.", "90.00", 60),
            "extraction": ("Extraction", "Simple tooth extraction.", "120.00", 45),
        }
        services = {}
        for slug, (name, description, price, duration) in specs.items():
            service, _ = Service.all_objects.update_or_create(
                clinic=clinic,
                slug=slug,
                defaults={
                    "name": name,
                    "description": description,
                    "price": Decimal(price),
                    "duration_minutes": duration,
                    "is_active": True,
                    "deleted_at": None,
                },
            )
            services[slug] = service
        return services

    def _patients(self, clinic):
        specs = {
            "ava": ("Ava", "Thompson", "female", "1988-04-12", "555-0101"),
            "noah": ("Noah", "Williams", "male", "1992-09-03", "555-0102"),
            "mia": ("Mia", "Patel", "female", "1979-12-21", "555-0103"),
            "liam": ("Liam", "Garcia", "male", "2001-06-18", "555-0104"),
            "sophia": ("Sophia", "Chen", "female", "1965-02-27", "555-0105"),
        }
        patients = {}
        for slug, (first, last, gender, dob, phone) in specs.items():
            patient, _ = Patient.all_objects.update_or_create(
                clinic=clinic,
                slug=slug,
                defaults={
                    "first_name": first,
                    "last_name": last,
                    "gender": gender,
                    "date_of_birth": dob,
                    "phone": phone,
                    "email": f"{slug}@patient.demo.local",
                    "address": "12 Demo Street",
                    "is_active": True,
                    "deleted_at": None,
                },
            )
            patients[slug] = patient
        return patients

    def _appointments(
        self,
        clinic,
        users,
        services,
        patients,
        today,
        tomorrow,
        yesterday,
    ):
        dentist = users["dentist"]
        reception = users["receptionist"]
        specs = [
            ("demo-appt-1", "ava", "checkup", today, 9, 0, 9, 30, "booked"),
            ("demo-appt-2", "noah", "cleaning", today, 10, 30, 11, 0, "confirmed"),
            ("demo-appt-3", "mia", "filling", today, 14, 0, 15, 0, "completed"),
            ("demo-appt-4", "liam", "checkup", tomorrow, 11, 0, 11, 30, "booked"),
            ("demo-appt-5", "sophia", "extraction", yesterday, 15, 0, 16, 0, "completed"),
        ]
        appointments = {}
        for (
            slug,
            patient_key,
            service_key,
            day,
            start_hour,
            start_minute,
            end_hour,
            end_minute,
            status,
        ) in specs:
            appointment, _ = Appointment.all_objects.update_or_create(
                clinic=clinic,
                slug=slug,
                defaults={
                    "patient": patients[patient_key],
                    "dentist": dentist,
                    "service": services[service_key],
                    "booked_by": reception,
                    "type": Appointment.Type.SCHEDULED,
                    "status": status,
                    "starts_at": _at(day, start_hour, start_minute),
                    "ends_at": _at(day, end_hour, end_minute),
                    "reason": services[service_key].name,
                    "cancel_reason": "",
                    "deleted_at": None,
                },
            )
            appointments[slug] = appointment
        return appointments

    def _queue(self, clinic, patient, today):
        entry = QueueEntry.objects.filter(
            clinic=clinic,
            patient=patient,
            queue_date=today,
        ).first()
        if entry is None:
            QueueEntry.objects.create(
                clinic=clinic,
                patient=patient,
                queue_date=today,
                status=QueueEntry.Status.WAITING,
                checked_in_at=timezone.now(),
            )

    def _inventory(self, clinic):
        categories = {}
        for slug, name in (
            ("consumables", "Consumables"),
            ("instruments", "Instruments"),
        ):
            category, _ = InventoryCategory.objects.get_or_create(
                clinic=clinic,
                name=name,
                defaults={"description": f"{name} for demo use."},
            )
            categories[slug] = category

        specs = [
            ("gloves", "Nitrile Gloves", "consumables", "GLV-001", "50", "20", "0.15"),
            ("masks", "Surgical Masks", "consumables", "MSK-001", "8", "10", "0.10"),
            ("anesthetic", "Local Anesthetic", "consumables", "ANS-001", "24", "10", "2.50"),
            ("mirror", "Dental Mirror", "instruments", "INS-001", "6", "2", "8.00"),
        ]
        for slug, name, category_key, sku, quantity, reorder, cost in specs:
            InventoryItem.objects.update_or_create(
                clinic=clinic,
                slug=slug,
                defaults={
                    "category": categories[category_key],
                    "name": name,
                    "sku": sku,
                    "unit": "box" if category_key == "consumables" else "piece",
                    "quantity": Decimal(quantity),
                    "reorder_level": Decimal(reorder),
                    "unit_cost": Decimal(cost),
                    "is_active": True,
                },
            )

    def _clinical(
        self,
        clinic,
        users,
        services,
        patients,
        appointments,
        today,
    ):
        visit, _ = Visit.all_objects.update_or_create(
            clinic=clinic,
            slug="demo-visit-1",
            defaults={
                "appointment": appointments["demo-appt-3"],
                "patient": patients["mia"],
                "dentist": users["dentist"],
                "visit_date": today,
                "chief_complaint": "Sensitivity on upper right molar.",
                "diagnosis": "Small occlusal cavity.",
                "notes": "Composite filling placed without complications.",
                "deleted_at": None,
            },
        )
        ToothRecord.objects.get_or_create(
            clinic=clinic,
            patient=patients["mia"],
            visit=visit,
            tooth_number="16",
            is_active=True,
            defaults={
                "surface": ToothRecord.Surface.OCCLUSAL,
                "condition": ToothRecord.Condition.FILLED,
                "notes": "Composite restoration.",
                "recorded_by": users["dentist"],
            },
        )
        prescription, _ = Prescription.all_objects.update_or_create(
            clinic=clinic,
            slug="demo-rx-1",
            defaults={
                "visit": visit,
                "patient": patients["mia"],
                "dentist": users["dentist"],
                "issued_on": today,
                "notes": "Take with food if sensitivity returns.",
                "deleted_at": None,
            },
        )
        PrescriptionItem.objects.get_or_create(
            prescription=prescription,
            medicine_name="Ibuprofen 400mg",
            defaults={
                "dosage": "1 tablet",
                "frequency": "Every 8 hours as needed",
                "duration": "3 days",
                "instructions": "Do not exceed 3 tablets daily.",
            },
        )
        Treatment.all_objects.update_or_create(
            clinic=clinic,
            slug="demo-treatment-1",
            defaults={
                "patient": patients["mia"],
                "visit": visit,
                "service": services["filling"],
                "dentist": users["dentist"],
                "tooth_number": "16",
                "status": Treatment.Status.COMPLETED,
                "cost": services["filling"].price,
                "planned_on": today,
                "completed_on": today,
                "notes": "Completed composite filling.",
                "followup_advice": "Avoid hard foods for 24 hours.",
                "deleted_at": None,
            },
        )
        return visit

    def _billing(self, clinic, users, patients, visit, services, today):
        invoice, _ = Invoice.objects.get_or_create(
            clinic=clinic,
            slug="demo-invoice-1",
            defaults={
                "patient": patients["mia"],
                "visit": visit,
                "created_by": users["receptionist"],
                "issued_on": today,
                "due_on": today + timedelta(days=14),
                "status": Invoice.Status.ISSUED,
                "notes": "Demo invoice for the completed filling.",
            },
        )
        item_specs = [
            ("Composite filling", services["filling"], Decimal("1")),
            ("Dental check-up", services["checkup"], Decimal("1")),
        ]
        for description, service, quantity in item_specs:
            InvoiceItem.objects.get_or_create(
                invoice=invoice,
                description=description,
                defaults={
                    "service": service,
                    "quantity": quantity,
                    "unit_price": service.price,
                },
            )
        invoice.recompute_totals()

        if not invoice.payments.filter(
            status=Payment.Status.COMPLETED
        ).exists():
            Payment.objects.create(
                clinic=clinic,
                invoice=invoice,
                amount=invoice.total,
                method=Payment.Method.CASH,
                paid_at=timezone.now(),
                received_by=users["receptionist"],
                notes="Paid in full at reception.",
            )
        invoice.recompute_paid_amount()
