import type {
  ClinicWorkspace,
  Permission,
  PermissionDefinition,
  RoleDefinition,
  RolePermissionMapping,
  StaffInviteRole,
  UserRole,
} from "@/types/saas"

export interface RoleMetadata {
  role: UserRole
  label: string
  shortLabel: string
  description: string
  defaultRoute: string
  loginRoute: string
}

export const SUPPORTED_ROLES: UserRole[] = [
  "CLINIC_ADMIN",
  "DENTIST",
  "RECEPTIONIST",
]

export const STAFF_INVITABLE_ROLES: StaffInviteRole[] = [
  "DENTIST",
  "RECEPTIONIST",
]

export const ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  CLINIC_ADMIN: {
    role: "CLINIC_ADMIN",
    label: "Clinic Admin",
    shortLabel: "Clinic Admin",
    description:
      "Full access to own clinic workspace: profile, staff invitations, treatments, billing, reports, settings, and subscription.",
    defaultRoute: "/dashboard",
    loginRoute: "/login",
  },
  DENTIST: {
    role: "DENTIST",
    label: "Dentist",
    shortLabel: "Dentist",
    description:
      "Manages assigned patients, medical/dental histories, dental records, treatment plans, prescriptions, and chair appointments.",
    defaultRoute: "/dashboard",
    loginRoute: "/login",
  },
  RECEPTIONIST: {
    role: "RECEPTIONIST",
    label: "Receptionist",
    shortLabel: "Receptionist",
    description:
      "Registers patients, manages appointments and front-desk check-ins, and records payments when permitted by the clinic.",
    defaultRoute: "/dashboard",
    loginRoute: "/login",
  },
}

export const ROLE_DEFINITIONS: RoleDefinition[] = SUPPORTED_ROLES.map((role) => ({
  id: role,
  name: role,
  label: ROLE_METADATA[role].label,
  description: ROLE_METADATA[role].description,
}))

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  { id: "clinic:view_overview", label: "Clinic Overview", description: "View workspace overview" },
  { id: "clinic:manage_staff", label: "Staff Management", description: "Invite, edit, and deactivate clinic staff" },
  { id: "clinic:manage_settings", label: "Clinic Settings", description: "Manage clinic profile and permissions" },
  { id: "clinic:manage_subscription", label: "Subscription", description: "Manage clinic subscription tier" },
  { id: "clinic:view_reports", label: "Reports", description: "View clinic operational and financial analytics" },
  { id: "patients:read", label: "View Patients", description: "View clinic patient directory" },
  { id: "patients:write", label: "Manage Patients", description: "Register and update patient contact records" },
  { id: "appointments:read", label: "View Appointments", description: "View clinic appointment schedule" },
  { id: "appointments:write", label: "Manage Appointments", description: "Create, reschedule, and cancel appointments" },
  { id: "checkins:manage", label: "Front-Desk Check-ins", description: "Manage patient arrival queue and check-ins" },
  { id: "treatments:read", label: "View Treatments", description: "View clinic services and fee catalog" },
  { id: "treatments:manage", label: "Manage Treatments", description: "Manage clinic services and pricing" },
  { id: "clinical:read", label: "View Dental Records", description: "View patient dental charts and clinical notes" },
  { id: "clinical:write", label: "Update Dental Records", description: "Create and update clinical dental records" },
  { id: "treatment_plans:read", label: "View Treatment Plans", description: "View patient treatment plans" },
  { id: "treatment_plans:write", label: "Manage Treatment Plans", description: "Create and update treatment plans" },
  { id: "prescriptions:read", label: "View Prescriptions", description: "View issued prescriptions" },
  { id: "prescriptions:write", label: "Create Prescriptions", description: "Issue patient prescriptions" },
  { id: "billing:read", label: "View Billing", description: "View invoices and payment balances" },
  { id: "billing:write", label: "Record Payments", description: "Record payments and settle invoices" },
]

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  CLINIC_ADMIN: [
    "clinic:view_overview",
    "clinic:manage_staff",
    "clinic:manage_settings",
    "clinic:manage_subscription",
    "clinic:view_reports",
    "patients:read",
    "patients:write",
    "appointments:read",
    "appointments:write",
    "checkins:manage",
    "treatments:read",
    "treatments:manage",
    "clinical:read",
    "clinical:write",
    "treatment_plans:read",
    "treatment_plans:write",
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
    "treatments:read",
    "clinical:read",
    "clinical:write",
    "treatment_plans:read",
    "treatment_plans:write",
    "prescriptions:read",
    "prescriptions:write",
  ],
  RECEPTIONIST: [
    "clinic:view_overview",
    "patients:read",
    "patients:write",
    "appointments:read",
    "appointments:write",
    "checkins:manage",
    "billing:read",
    "billing:write",
  ],
}

export const ROLE_PERMISSION_MAPPINGS: RolePermissionMapping[] = SUPPORTED_ROLES.flatMap(
  (role) =>
    ROLE_PERMISSIONS[role].map((permission) => ({
      role,
      permission,
    }))
)

export function normalizeBackendRole(roleSlug?: string | null): UserRole | null {
  if (!roleSlug) return null
  const normalized = roleSlug.trim().toLowerCase()
  if (normalized === "clinic-admin" || normalized === "clinic_admin") {
    return "CLINIC_ADMIN"
  }
  if (normalized === "dentist") {
    return "DENTIST"
  }
  if (normalized === "receptionist") {
    return "RECEPTIONIST"
  }
  return null
}

export function hasPermission(
  role: UserRole | null | undefined,
  permission: Permission,
  clinic?: ClinicWorkspace | null
): boolean {
  if (!role) return false
  if (
    role === "RECEPTIONIST" &&
    (permission === "billing:read" || permission === "billing:write") &&
    clinic &&
    !clinic.allowReceptionistBilling
  ) {
    return false
  }
  return ROLE_PERMISSIONS[role].includes(permission)
}

export function getDefaultDashboardPath(role?: UserRole | null): string {
  if (!role) return "/dashboard"
  return ROLE_METADATA[role].defaultRoute
}

export interface DashboardNavItem {
  id: string
  label: string
  href: string
  requiredPermission: Permission
  icon:
    | "layout-dashboard"
    | "users"
    | "calendar"
    | "user-cog"
    | "stethoscope"
    | "file-text"
    | "clipboard-list"
    | "pill"
    | "user-check"
    | "receipt"
    | "bar-chart"
    | "settings"
    | "credit-card"
}

export function getNavItemsForRole(
  role: UserRole | null | undefined,
  clinic?: ClinicWorkspace | null
): DashboardNavItem[] {
  if (!role) return []

  if (role === "CLINIC_ADMIN") {
    return [
      {
        id: "overview",
        label: "Overview",
        href: "/dashboard",
        requiredPermission: "clinic:view_overview",
        icon: "layout-dashboard",
      },
      {
        id: "patients",
        label: "Patients",
        href: "/dashboard/patients",
        requiredPermission: "patients:read",
        icon: "users",
      },
      {
        id: "appointments",
        label: "Appointments",
        href: "/dashboard/appointments",
        requiredPermission: "appointments:read",
        icon: "calendar",
      },
      {
        id: "staff",
        label: "Dentists & Staff",
        href: "/dashboard/staff",
        requiredPermission: "clinic:manage_staff",
        icon: "user-cog",
      },
      {
        id: "treatments",
        label: "Treatments",
        href: "/dashboard/treatments",
        requiredPermission: "treatments:manage",
        icon: "stethoscope",
      },
      {
        id: "billing",
        label: "Billing",
        href: "/dashboard/billing",
        requiredPermission: "billing:read",
        icon: "receipt",
      },
      {
        id: "reports",
        label: "Reports",
        href: "/dashboard/reports",
        requiredPermission: "clinic:view_reports",
        icon: "bar-chart",
      },
      {
        id: "settings",
        label: "Clinic Settings",
        href: "/dashboard/settings",
        requiredPermission: "clinic:manage_settings",
        icon: "settings",
      },
      {
        id: "subscription",
        label: "Subscription",
        href: "/dashboard/subscription",
        requiredPermission: "clinic:manage_subscription",
        icon: "credit-card",
      },
    ]
  }

  if (role === "DENTIST") {
    return [
      {
        id: "overview",
        label: "Overview",
        href: "/dashboard",
        requiredPermission: "clinic:view_overview",
        icon: "layout-dashboard",
      },
      {
        id: "patients",
        label: "My Patients",
        href: "/dashboard/patients",
        requiredPermission: "patients:read",
        icon: "users",
      },
      {
        id: "appointments",
        label: "Appointments",
        href: "/dashboard/appointments",
        requiredPermission: "appointments:read",
        icon: "calendar",
      },
      {
        id: "clinical",
        label: "Dental Records",
        href: "/dashboard/clinical",
        requiredPermission: "clinical:read",
        icon: "file-text",
      },
      {
        id: "treatment-plans",
        label: "Treatment Plans",
        href: "/dashboard/treatment-plans",
        requiredPermission: "treatment_plans:read",
        icon: "clipboard-list",
      },
      {
        id: "prescriptions",
        label: "Prescriptions",
        href: "/dashboard/prescriptions",
        requiredPermission: "prescriptions:read",
        icon: "pill",
      },
      {
        id: "settings",
        label: "Settings",
        href: "/dashboard/settings",
        requiredPermission: "clinic:view_overview",
        icon: "settings",
      },
    ]
  }

  const receptionistItems: DashboardNavItem[] = [
    {
      id: "overview",
      label: "Overview",
      href: "/dashboard",
      requiredPermission: "clinic:view_overview",
      icon: "layout-dashboard",
    },
    {
      id: "patients",
      label: "Patients",
      href: "/dashboard/patients",
      requiredPermission: "patients:read",
      icon: "users",
    },
    {
      id: "appointments",
      label: "Appointments",
      href: "/dashboard/appointments",
      requiredPermission: "appointments:read",
      icon: "calendar",
    },
    {
      id: "check-ins",
      label: "Check-ins",
      href: "/dashboard/check-ins",
      requiredPermission: "checkins:manage",
      icon: "user-check",
    },
    {
      id: "billing",
      label: "Billing / Payments",
      href: "/dashboard/billing",
      requiredPermission: "billing:read",
      icon: "receipt",
    },
    {
      id: "settings",
      label: "Settings",
      href: "/dashboard/settings",
      requiredPermission: "clinic:view_overview",
      icon: "settings",
    },
  ]

  return receptionistItems.filter((item) =>
    hasPermission(role, item.requiredPermission, clinic)
  )
}
