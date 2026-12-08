import {
  MOCK_APPOINTMENTS,
  MOCK_AUTH_ACCOUNTS,
  MOCK_CLINICAL_RECORDS,
  MOCK_CLINICS,
  MOCK_CLINIC_MEMBERSHIPS,
  MOCK_INVITATIONS,
  MOCK_INVOICES,
  MOCK_PATIENTS,
  MOCK_PRESCRIPTIONS,
  MOCK_STAFF,
  MOCK_SUBSCRIPTION_PLANS,
  MOCK_TREATMENT_CATALOG,
  MOCK_TREATMENT_PLANS,
  MOCK_USERS,
} from "@/data/mockSaasData"
import type {
  AppointmentRecord,
  AuthAccountRecord,
  AuthSession,
  ClinicMembership,
  ClinicWorkspace,
  DentalRecordEntry,
  InvoiceRecord,
  PatientRecord,
  PrescriptionRecord,
  SessionRecord,
  StaffInvitation,
  StaffMember,
  SubscriptionPlan,
  TreatmentCatalogItem,
  TreatmentPlanRecord,
  UserAccount,
} from "@/types/saas"

/**
 * LocalStorage-backed mock store for frontend-only development.
 * Version bumped to v3 for simplified 3-role multi-tenant entities.
 */

const STORE_KEY = "dentalops.mock.db.v3"
const SESSION_KEY = "dentalops.mock.session.v3"

export interface MockDatabaseState {
  plans: SubscriptionPlan[]
  clinics: ClinicWorkspace[]
  users: UserAccount[]
  authAccounts: AuthAccountRecord[]
  memberships: ClinicMembership[]
  sessions: SessionRecord[]
  staff: StaffMember[]
  invitations: StaffInvitation[]
  patients: PatientRecord[]
  appointments: AppointmentRecord[]
  clinicalRecords: DentalRecordEntry[]
  treatmentCatalog: TreatmentCatalogItem[]
  treatmentPlans: TreatmentPlanRecord[]
  prescriptions: PrescriptionRecord[]
  invoices: InvoiceRecord[]
}

function createInitialState(): MockDatabaseState {
  return {
    plans: structuredClone(MOCK_SUBSCRIPTION_PLANS),
    clinics: structuredClone(MOCK_CLINICS),
    users: structuredClone(MOCK_USERS),
    authAccounts: structuredClone(MOCK_AUTH_ACCOUNTS),
    memberships: structuredClone(MOCK_CLINIC_MEMBERSHIPS),
    sessions: [],
    staff: structuredClone(MOCK_STAFF),
    invitations: structuredClone(MOCK_INVITATIONS),
    patients: structuredClone(MOCK_PATIENTS),
    appointments: structuredClone(MOCK_APPOINTMENTS),
    clinicalRecords: structuredClone(MOCK_CLINICAL_RECORDS),
    treatmentCatalog: structuredClone(MOCK_TREATMENT_CATALOG),
    treatmentPlans: structuredClone(MOCK_TREATMENT_PLANS),
    prescriptions: structuredClone(MOCK_PRESCRIPTIONS),
    invoices: structuredClone(MOCK_INVOICES),
  }
}

export function readMockState(): MockDatabaseState {
  if (typeof window === "undefined") {
    return createInitialState()
  }

  try {
    const raw = window.localStorage.getItem(STORE_KEY)
    if (!raw) {
      const seed = createInitialState()
      window.localStorage.setItem(STORE_KEY, JSON.stringify(seed))
      return seed
    }
    return JSON.parse(raw) as MockDatabaseState
  } catch {
    return createInitialState()
  }
}

export function writeMockState(next: MockDatabaseState): void {
  if (typeof window === "undefined") return
  window.localStorage.setItem(STORE_KEY, JSON.stringify(next))
}

export function readStoredSession(): AuthSession | null {
  if (typeof window === "undefined") return null
  try {
    const raw =
      window.localStorage.getItem(SESSION_KEY) ??
      window.sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AuthSession
  } catch {
    return null
  }
}

export function writeStoredSession(
  session: AuthSession | null,
  rememberMe = true
): void {
  if (typeof window === "undefined") return
  if (!session) {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
    return
  }
  const serialized = JSON.stringify(session)
  if (rememberMe) {
    window.localStorage.setItem(SESSION_KEY, serialized)
    window.sessionStorage.removeItem(SESSION_KEY)
  } else {
    window.sessionStorage.setItem(SESSION_KEY, serialized)
    window.localStorage.removeItem(SESSION_KEY)
  }
}

export function resetMockState(): void {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(STORE_KEY)
  window.localStorage.removeItem(SESSION_KEY)
  window.sessionStorage.removeItem(SESSION_KEY)
}
