import type {
  ClinicStaffRole,
  LoginPortalScope,
  Permission,
  UserRole,
} from "@/types/saas"

export interface RoleMetadata {
  role: UserRole
  label: string
  shortLabel: string
  description: string
  defaultRoute: string
  loginRoute: string
  scope: "PLATFORM" | "CLINIC" | "PATIENT"
}

export const ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  SUPER_ADMIN: {
    role: "SUPER_ADMIN",
    label: "Platform Super Admin",
    shortLabel: "Super Admin",
    description:
      "Oversees subscribed dental clinics, platform plans, and multi-tenant system metrics.",
    defaultRoute: "/platform/dashboard",
    loginRoute: "/platform-login",
    scope: "PLATFORM",
  },
  CLINIC_ADMIN: {
    role: "CLINIC_ADMIN",
    label: "Clinic Admin",
    shortLabel: "Clinic Admin",
    description:
      "Manages clinic workspace operations, staff invitations, role assignments, and reports.",
    defaultRoute: "/dashboard",
    loginRoute: "/clinic-login",
    scope: "CLINIC",
  },
  DENTIST: {
    role: "DENTIST",
    label: "Dentist",
    shortLabel: "Dentist",
    description:
      "Conducts patient examinations, updates dental charts, clinical notes, and prescriptions.",
    defaultRoute: "/dashboard",
    loginRoute: "/clinic-login",
    scope: "CLINIC",
  },
  RECEPTIONIST: {
    role: "RECEPTIONIST",
    label: "Receptionist",
    shortLabel: "Receptionist",
    description:
      "Coordinates patient intake, appointment scheduling, check-ins, and front-desk billing.",
    defaultRoute: "/dashboard",
    loginRoute: "/clinic-login",
    scope: "CLINIC",
  },
  DENTAL_ASSISTANT: {
    role: "DENTAL_ASSISTANT",
    label: "Dental Assistant",
    shortLabel: "Dental Assistant",
    description:
      "Supports chairside readiness, patient preparation, and clinical chart assistance.",
    defaultRoute: "/dashboard",
    loginRoute: "/clinic-login",
    scope: "CLINIC",
  },
  ACCOUNTANT: {
    role: "ACCOUNTANT",
    label: "Accountant",
    shortLabel: "Accountant",
    description:
      "Tracks clinic invoices, patient payments, balances, and financial summaries.",
    defaultRoute: "/dashboard",
    loginRoute: "/clinic-login",
    scope: "CLINIC",
  },
  PATIENT: {
    role: "PATIENT",
    label: "Patient Portal User",
    shortLabel: "Patient",
    description:
      "Views personal upcoming appointments, treatment summaries, prescriptions, and invoices.",
    defaultRoute: "/portal",
    loginRoute: "/portal-login",
    scope: "PATIENT",
  },
}

export const CLINIC_STAFF_ROLES: ClinicStaffRole[] = [
  "CLINIC_ADMIN",
  "DENTIST",
  "RECEPTIONIST",
  "DENTAL_ASSISTANT",
  "ACCOUNTANT",
]

export const CLINIC_ASSIGNABLE_ROLES: ClinicStaffRole[] = [...CLINIC_STAFF_ROLES]

export const PORTAL_ALLOWED_ROLES: Record<LoginPortalScope, UserRole[]> = {
  platform: ["SUPER_ADMIN"],
  clinic: CLINIC_STAFF_ROLES,
  patient: ["PATIENT"],
}

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  SUPER_ADMIN: ["platform:view_overview", "platform:manage_clinics"],
  CLINIC_ADMIN: [
    "clinic:view_overview",
    "clinic:manage_staff",
    "clinic:manage_settings",
    "patients:read",
    "patients:write",
    "appointments:read",
    "appointments:write",
    "clinical:read",
    "clinical:write",
    "prescriptions:read",
    "prescriptions:write",
    "billing:read",
    "billing:write",
  ],
  DENTIST: [
    "clinic:view_overview",
    "patients:read",
    "patients:write",
    "appointments:read",
    "appointments:write",
    "clinical:read",
    "clinical:write",
    "prescriptions:read",
    "prescriptions:write",
  ],
  RECEPTIONIST: [
    "clinic:view_overview",
    "patients:read",
    "patients:write",
    "appointments:read",
    "appointments:write",
    "billing:read",
  ],
  DENTAL_ASSISTANT: [
    "clinic:view_overview",
    "patients:read",
    "appointments:read",
    "clinical:read",
    "clinical:write",
  ],
  ACCOUNTANT: ["clinic:view_overview", "billing:read", "billing:write"],
  PATIENT: [
    "portal:view_appointments",
    "portal:view_records",
    "portal:view_billing",
  ],
}

export function hasPermission(role: UserRole | null | undefined, permission: Permission) {
  if (!role) return false
  return ROLE_PERMISSIONS[role].includes(permission)
}

export function getDefaultDashboardPath(role: UserRole): string {
  return ROLE_METADATA[role].defaultRoute
}

export function getLoginPathForRole(role: UserRole | null | undefined): string {
  if (!role) return "/clinic-login"
  return ROLE_METADATA[role].loginRoute
}

export interface DashboardNavItem {
  id: string
  label: string
  href: string
  requiredPermission: Permission
  icon:
    | "layout-dashboard"
    | "building"
    | "calendar"
    | "users"
    | "file-text"
    | "receipt"
    | "user-cog"
}

export const PLATFORM_NAV_ITEMS: DashboardNavItem[] = [
  {
    id: "platform-overview",
    label: "Platform Overview",
    href: "/platform/dashboard",
    requiredPermission: "platform:view_overview",
    icon: "layout-dashboard",
  },
]

export const CLINIC_NAV_ITEMS: DashboardNavItem[] = [
  {
    id: "clinic-overview",
    label: "Dashboard",
    href: "/dashboard",
    requiredPermission: "clinic:view_overview",
    icon: "layout-dashboard",
  },
  {
    id: "clinic-appointments",
    label: "Appointments",
    href: "/dashboard/appointments",
    requiredPermission: "appointments:read",
    icon: "calendar",
  },
  {
    id: "clinic-patients",
    label: "Patients",
    href: "/dashboard/patients",
    requiredPermission: "patients:read",
    icon: "users",
  },
  {
    id: "clinic-clinical",
    label: "Dental Records",
    href: "/dashboard/clinical",
    requiredPermission: "clinical:read",
    icon: "file-text",
  },
  {
    id: "clinic-billing",
    label: "Billing & Invoices",
    href: "/dashboard/billing",
    requiredPermission: "billing:read",
    icon: "receipt",
  },
  {
    id: "clinic-staff",
    label: "Staff Management",
    href: "/dashboard/staff",
    requiredPermission: "clinic:manage_staff",
    icon: "user-cog",
  },
]

export const PATIENT_PORTAL_NAV_ITEMS: DashboardNavItem[] = [
  {
    id: "portal-overview",
    label: "My Dental Portal",
    href: "/portal",
    requiredPermission: "portal:view_appointments",
    icon: "layout-dashboard",
  },
]
