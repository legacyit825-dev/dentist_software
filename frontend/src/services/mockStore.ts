import {
  MOCK_APPOINTMENTS,
  MOCK_CLINICAL_RECORDS,
  MOCK_CLINICS,
  MOCK_INVITATIONS,
  MOCK_INVOICES,
  MOCK_PATIENTS,
  MOCK_PRESCRIPTIONS,
  MOCK_STAFF,
  MOCK_SUBSCRIPTION_PLANS,
  MOCK_USERS,
} from "@/data/mockSaasData"
import type {
  AppointmentRecord,
  AuthSession,
  ClinicWorkspace,
  DentalRecordEntry,
  InvoiceRecord,
  PatientRecord,
  PrescriptionRecord,
  StaffInvitation,
  StaffMember,
  SubscriptionPlan,
  UserAccount,
} from "@/types/saas"

/**
 * Simulated browser-persisted mock state for frontend-only SaaS development.
 * Replace calls to this store with real backend HTTP calls in authService and clinicApiService.
 */

export interface MockSaasState {
  clinics: ClinicWorkspace[]
  plans: SubscriptionPlan[]
  users: UserAccount[]
  staff: StaffMember[]
  invitations: StaffInvitation[]
  patients: PatientRecord[]
  appointments: AppointmentRecord[]
  clinicalRecords: DentalRecordEntry[]
  prescriptions: PrescriptionRecord[]
  invoices: InvoiceRecord[]
  passwordResetTokens: Record<string, string>
}

const STORAGE_KEY = "harborview_saas_mock_state_v1"
const SESSION_KEY = "harborview_saas_mock_session_v1"

function createInitialState(): MockSaasState {
  return {
    clinics: structuredClone(MOCK_CLINICS),
    plans: structuredClone(MOCK_SUBSCRIPTION_PLANS),
    users: structuredClone(MOCK_USERS),
    staff: structuredClone(MOCK_STAFF),
    invitations: structuredClone(MOCK_INVITATIONS),
    patients: structuredClone(MOCK_PATIENTS),
    appointments: structuredClone(MOCK_APPOINTMENTS),
    clinicalRecords: structuredClone(MOCK_CLINICAL_RECORDS),
    prescriptions: structuredClone(MOCK_PRESCRIPTIONS),
    invoices: structuredClone(MOCK_INVOICES),
    passwordResetTokens: {},
  }
}

let memoryState: MockSaasState | null = null

export function readMockState(): MockSaasState {
  if (typeof window === "undefined") {
    return createInitialState()
  }

  if (memoryState) {
    return memoryState
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as MockSaasState
      if (parsed && Array.isArray(parsed.clinics) && Array.isArray(parsed.users)) {
        memoryState = parsed
        return memoryState
      }
    }
  } catch {
    // Fallback cleanly to initial mock dataset
  }

  memoryState = createInitialState()
  writeMockState(memoryState)
  return memoryState
}

export function writeMockState(nextState: MockSaasState): void {
  memoryState = nextState
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState))
    } catch {
      // Ignore storage quota issues in restricted browser contexts
    }
  }
}

export function readStoredSession(): AuthSession | null {
  if (typeof window === "undefined") return null
  try {
    const rawLocal = window.localStorage.getItem(SESSION_KEY)
    if (rawLocal) return JSON.parse(rawLocal) as AuthSession

    const rawSession = window.sessionStorage.getItem(SESSION_KEY)
    if (rawSession) return JSON.parse(rawSession) as AuthSession
    return null
  } catch {
    return null
  }
}

export function writeStoredSession(
  session: AuthSession | null,
  rememberMe = true
): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
    if (session) {
      const target = rememberMe ? window.localStorage : window.sessionStorage
      target.setItem(SESSION_KEY, JSON.stringify(session))
    }
  } catch {
    // Ignore storage issues
  }
}

export function resetMockSaasData(): void {
  const initial = createInitialState()
  writeMockState(initial)
  writeStoredSession(null)
}
