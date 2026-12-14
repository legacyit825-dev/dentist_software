import type { UserRole } from "@/types/saas"

export interface SeededDemoAccount {
  id: string
  role: UserRole
  roleLabel: string
  roleSlug: "clinic-admin" | "dentist" | "receptionist"
  name: string
  email: string
  password: string
  clinicName: string
  specialization?: string
}

/**
 * Accounts provisioned in Django by:
 *   python manage.py seed_demo
 *
 * Authentication still goes through POST /v1/users/auth/login/ (no mock bypass).
 */
export const SEEDED_DEMO_COMMAND = "python manage.py seed_demo"
export const SEEDED_DEMO_PASSWORD = "DemoPass123!"
export const SEEDED_PLATFORM_ACCOUNT_EMAIL = "platform@demo.local"

export const SEEDED_DEMO_ACCOUNTS: SeededDemoAccount[] = [
  {
    id: "seed-clinic-admin",
    role: "CLINIC_ADMIN",
    roleLabel: "Clinic Admin",
    roleSlug: "clinic-admin",
    name: "Demo Admin",
    email: "admin@demo.local",
    password: SEEDED_DEMO_PASSWORD,
    clinicName: "Demo Dental Clinic",
    specialization: "Clinic manager",
  },
  {
    id: "seed-dentist",
    role: "DENTIST",
    roleLabel: "Dentist",
    roleSlug: "dentist",
    name: "Dr. Maya Dentist",
    email: "dentist@demo.local",
    password: SEEDED_DEMO_PASSWORD,
    clinicName: "Demo Dental Clinic",
    specialization: "General dentistry",
  },
  {
    id: "seed-receptionist",
    role: "RECEPTIONIST",
    roleLabel: "Receptionist",
    roleSlug: "receptionist",
    name: "Rita Reception",
    email: "reception@demo.local",
    password: SEEDED_DEMO_PASSWORD,
    clinicName: "Demo Dental Clinic",
  },
]
