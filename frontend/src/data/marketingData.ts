export type ProductModuleId =
  | "patient-management"
  | "appointment-scheduling"
  | "digital-dental-chart"
  | "treatment-planning"
  | "prescriptions-notes"
  | "billing-payments"
  | "staff-management"
  | "reports-analytics"

export type FeatureId =
  | "patient-management"
  | "appointment-scheduling"
  | "digital-dental-chart"
  | "treatment-planning"
  | "billing-payments"
  | "reports-analytics"
  | "staff-management"

export type TeamRoleTabId =
  | "clinic-admin"
  | "dentist"
  | "receptionist"
  | "dental-assistant"
  | "accountant"

export type FaqItemId =
  | "what-is-platform"
  | "multiple-clinics"
  | "manage-staff"
  | "appointments-records"
  | "how-subscription-works"
  | "upgrade-subscription"
  | "how-to-register"
  | "role-permissions"

export const MARKETING_NAV_LINKS = [
  { id: "product", href: "#product", key: "product" },
  { id: "features", href: "#features", key: "features" },
  { id: "solutions", href: "#solutions", key: "solutions" },
  { id: "pricing", href: "#pricing", key: "pricing" },
  { id: "about", href: "#about", key: "about" },
] as const

export const PRODUCT_MODULE_IDS: ProductModuleId[] = [
  "patient-management",
  "appointment-scheduling",
  "digital-dental-chart",
  "treatment-planning",
  "prescriptions-notes",
  "billing-payments",
  "staff-management",
  "reports-analytics",
]

export const FEATURE_IDS: FeatureId[] = [
  "patient-management",
  "appointment-scheduling",
  "digital-dental-chart",
  "treatment-planning",
  "billing-payments",
  "reports-analytics",
  "staff-management",
]

export const TEAM_ROLE_IDS: TeamRoleTabId[] = [
  "clinic-admin",
  "dentist",
  "receptionist",
  "dental-assistant",
  "accountant",
]

export const MULTI_TENANT_PILLAR_IDS = [
  "independent-workspaces",
  "separate-records",
  "role-based-access",
  "clinic-settings",
  "subscription-access",
  "centralized-platform",
] as const

export const FAQ_ITEM_IDS: FaqItemId[] = [
  "what-is-platform",
  "multiple-clinics",
  "manage-staff",
  "appointments-records",
  "how-subscription-works",
  "upgrade-subscription",
  "how-to-register",
  "role-permissions",
]

/**
 * Illustrative sample records shown inside the Hero & Product Preview mock UI.
 * Clearly labeled in the UI as illustrative product preview data, not live clinic statistics.
 */
export const HERO_PREVIEW_APPOINTMENTS = [
  {
    time: "09:30 AM",
    patient: "Patient A. Miller",
    procedure: "Routine Exam & Prophylaxis",
    clinician: "Dr. E. Martinez",
    chair: "Chair 1",
    status: "Checked In",
  },
  {
    time: "10:15 AM",
    patient: "Patient R. Bennett",
    procedure: "Endodontic Follow-Up (#19)",
    clinician: "Dr. D. Patel",
    chair: "Chair 2",
    status: "In Treatment",
  },
  {
    time: "11:30 AM",
    patient: "Patient S. Takahashi",
    procedure: "Clear Aligner Progress Scan",
    clinician: "Dr. S. Rodriguez",
    chair: "Chair 3",
    status: "Scheduled",
  },
] as const

export const HERO_PREVIEW_ACTIVITY = [
  {
    time: "09:18 AM",
    detail: "Intake form verified for Patient A. Miller at Front Desk",
  },
  {
    time: "09:42 AM",
    detail: "Tooth #19 chart note saved by Dr. D. Patel",
  },
  {
    time: "10:05 AM",
    detail: "Invoice #INV-2048 marked paid ($215.00)",
  },
] as const
