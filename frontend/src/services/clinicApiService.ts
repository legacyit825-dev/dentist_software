import { hasPermission } from "@/config/roles"
import { readMockState, writeMockState } from "@/services/mockStore"
import type {
  AppointmentRecord,
  AppointmentStatus,
  AuthSession,
  ClinicStaffRole,
  ClinicWorkspace,
  DentalRecordEntry,
  InvoiceRecord,
  PatientRecord,
  Permission,
  PrescriptionRecord,
  StaffInvitation,
  StaffMember,
  SubscriptionPlan,
  SubscriptionPlanId,
} from "@/types/saas"

/**
 * Frontend API Service Abstraction (Simulated with Tenant Isolation).
 *
 * Every tenant-scoped method validates:
 * 1. Active authenticated session
 * 2. Caller belongs to the requested `clinicId`
 * 3. Caller's active role holds the required permission
 *
 * Replace the internal mockStore operations with fetch/axios requests when the backend is ready.
 */

function assertClinicAccess(
  session: AuthSession | null,
  clinicId: string,
  permission: Permission
): void {
  if (!session) {
    throw new Error("Authentication required.")
  }

  if (session.platformRole === "SUPER_ADMIN") {
    throw new Error("Platform Super Admin cannot access clinic patient records directly.")
  }

  const membership = session.memberships.find(
    (m) => m.clinicId === clinicId && m.isActive
  )
  if (!membership) {
    throw new Error("Tenant isolation violation: user does not belong to this clinic.")
  }

  if (!hasPermission(membership.role, permission)) {
    throw new Error(`Permission denied: missing ${permission}.`)
  }
}

function assertSuperAdmin(session: AuthSession | null, permission: Permission): void {
  if (!session || session.platformRole !== "SUPER_ADMIN") {
    throw new Error("Platform Super Admin authorization required.")
  }
  if (!hasPermission(session.activeRole, permission)) {
    throw new Error(`Permission denied: missing ${permission}.`)
  }
}

export interface PlatformClinicSummary extends ClinicWorkspace {
  staffCount: number
  patientCount: number
  monthlyRevenueUsd: number
}

export interface PatientPortalSnapshot {
  clinic: ClinicWorkspace | null
  patient: PatientRecord | null
  appointments: AppointmentRecord[]
  clinicalRecords: DentalRecordEntry[]
  prescriptions: PrescriptionRecord[]
  invoices: InvoiceRecord[]
}

export const clinicApiService = {
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    const state = readMockState()
    return state.plans
  },

  async getPlatformClinics(session: AuthSession | null): Promise<PlatformClinicSummary[]> {
    assertSuperAdmin(session, "platform:view_overview")
    const state = readMockState()

    return state.clinics.map((clinic) => {
      const plan = state.plans.find((p) => p.id === clinic.planId)
      const staffCount = state.staff.filter((s) => s.clinicId === clinic.id).length
      const patientCount = state.patients.filter((p) => p.clinicId === clinic.id).length
      return {
        ...clinic,
        staffCount,
        patientCount,
        monthlyRevenueUsd: clinic.status === "ACTIVE" ? (plan?.monthlyPriceUsd ?? 0) : 0,
      }
    })
  },

  async updatePlatformClinic(
    session: AuthSession | null,
    clinicId: string,
    updates: { status?: ClinicWorkspace["status"]; planId?: SubscriptionPlanId }
  ): Promise<ClinicWorkspace> {
    assertSuperAdmin(session, "platform:manage_clinics")
    const state = readMockState()
    const target = state.clinics.find((c) => c.id === clinicId)
    if (!target) {
      throw new Error("Clinic workspace not found.")
    }

    const updatedClinic: ClinicWorkspace = { ...target, ...updates }
    writeMockState({
      ...state,
      clinics: state.clinics.map((c) => (c.id === clinicId ? updatedClinic : c)),
    })
    return updatedClinic
  },

  async getUserClinics(session: AuthSession | null): Promise<ClinicWorkspace[]> {
    if (!session) return []
    const state = readMockState()
    const allowedIds = new Set(
      session.memberships.filter((m) => m.isActive).map((m) => m.clinicId)
    )
    return state.clinics.filter((c) => allowedIds.has(c.id))
  },

  async getClinicWorkspace(
    session: AuthSession | null,
    clinicId: string
  ): Promise<ClinicWorkspace | null> {
    assertClinicAccess(session, clinicId, "clinic:view_overview")
    const state = readMockState()
    return state.clinics.find((c) => c.id === clinicId) ?? null
  },

  async getPatients(
    session: AuthSession | null,
    clinicId: string
  ): Promise<PatientRecord[]> {
    assertClinicAccess(session, clinicId, "patients:read")
    const state = readMockState()
    return state.patients.filter((p) => p.clinicId === clinicId)
  },

  async createPatient(
    session: AuthSession | null,
    clinicId: string,
    input: {
      fullName: string
      phone: string
      email: string
      dateOfBirth: string
      assignedDentist: string
    }
  ): Promise<PatientRecord> {
    assertClinicAccess(session, clinicId, "patients:write")
    const state = readMockState()
    const clinicCount = state.patients.filter((p) => p.clinicId === clinicId).length
    const prefix = clinicId.includes("oakridge") ? "OK" : "HV"

    const newPatient: PatientRecord = {
      id: `pat-${Date.now()}`,
      clinicId,
      patientCode: `${prefix}-${1050 + clinicCount}`,
      fullName: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      dateOfBirth: input.dateOfBirth,
      lastVisit: new Date().toISOString().slice(0, 10),
      assignedDentist: input.assignedDentist.trim(),
      status: "ACTIVE",
    }

    writeMockState({
      ...state,
      patients: [newPatient, ...state.patients],
    })
    return newPatient
  },

  async getAppointments(
    session: AuthSession | null,
    clinicId: string
  ): Promise<AppointmentRecord[]> {
    assertClinicAccess(session, clinicId, "appointments:read")
    const state = readMockState()
    return state.appointments.filter((a) => a.clinicId === clinicId)
  },

  async createAppointment(
    session: AuthSession | null,
    clinicId: string,
    input: {
      patientName: string
      dentistName: string
      treatmentType: string
      date: string
      time: string
      room: string
    }
  ): Promise<AppointmentRecord> {
    assertClinicAccess(session, clinicId, "appointments:write")
    const state = readMockState()
    const newAppt: AppointmentRecord = {
      id: `appt-${Date.now()}`,
      clinicId,
      patientId: `pat-temp-${Date.now()}`,
      patientName: input.patientName.trim(),
      dentistName: input.dentistName.trim(),
      treatmentType: input.treatmentType.trim(),
      date: input.date,
      time: input.time,
      room: input.room.trim() || "Suite 1",
      status: "SCHEDULED",
    }

    writeMockState({
      ...state,
      appointments: [newAppt, ...state.appointments],
    })
    return newAppt
  },

  async updateAppointmentStatus(
    session: AuthSession | null,
    clinicId: string,
    appointmentId: string,
    status: AppointmentStatus
  ): Promise<AppointmentRecord> {
    assertClinicAccess(session, clinicId, "appointments:write")
    const state = readMockState()
    const target = state.appointments.find(
      (a) => a.id === appointmentId && a.clinicId === clinicId
    )
    if (!target) {
      throw new Error("Appointment not found in active clinic workspace.")
    }

    const updated: AppointmentRecord = { ...target, status }
    writeMockState({
      ...state,
      appointments: state.appointments.map((a) =>
        a.id === appointmentId ? updated : a
      ),
    })
    return updated
  },

  async getClinicalRecords(
    session: AuthSession | null,
    clinicId: string
  ): Promise<DentalRecordEntry[]> {
    assertClinicAccess(session, clinicId, "clinical:read")
    const state = readMockState()
    return state.clinicalRecords.filter((r) => r.clinicId === clinicId)
  },

  async createClinicalRecord(
    session: AuthSession | null,
    clinicId: string,
    input: {
      patientName: string
      toothNotation: string
      diagnosis: string
      treatmentPerformed: string
      clinicalNote: string
    }
  ): Promise<DentalRecordEntry> {
    assertClinicAccess(session, clinicId, "clinical:write")
    const state = readMockState()
    const newRecord: DentalRecordEntry = {
      id: `rec-${Date.now()}`,
      clinicId,
      patientId: `pat-rec-${Date.now()}`,
      patientName: input.patientName.trim(),
      toothNotation: input.toothNotation.trim(),
      diagnosis: input.diagnosis.trim(),
      treatmentPerformed: input.treatmentPerformed.trim(),
      clinicalNote: input.clinicalNote.trim(),
      dentistName: session?.fullName ?? "Clinic Clinician",
      recordedAt: new Date().toISOString().slice(0, 10),
      prepStatus: "CHART_UPDATED",
    }

    writeMockState({
      ...state,
      clinicalRecords: [newRecord, ...state.clinicalRecords],
    })
    return newRecord
  },

  async updateRecordPrepStatus(
    session: AuthSession | null,
    clinicId: string,
    recordId: string,
    prepStatus: DentalRecordEntry["prepStatus"]
  ): Promise<DentalRecordEntry> {
    assertClinicAccess(session, clinicId, "clinical:write")
    const state = readMockState()
    const target = state.clinicalRecords.find(
      (r) => r.id === recordId && r.clinicId === clinicId
    )
    if (!target) {
      throw new Error("Clinical record not found in active clinic workspace.")
    }

    const updated: DentalRecordEntry = { ...target, prepStatus }
    writeMockState({
      ...state,
      clinicalRecords: state.clinicalRecords.map((r) =>
        r.id === recordId ? updated : r
      ),
    })
    return updated
  },

  async getPrescriptions(
    session: AuthSession | null,
    clinicId: string
  ): Promise<PrescriptionRecord[]> {
    assertClinicAccess(session, clinicId, "prescriptions:read")
    const state = readMockState()
    return state.prescriptions.filter((p) => p.clinicId === clinicId)
  },

  async createPrescription(
    session: AuthSession | null,
    clinicId: string,
    input: {
      patientName: string
      medication: string
      dosage: string
      duration: string
    }
  ): Promise<PrescriptionRecord> {
    assertClinicAccess(session, clinicId, "prescriptions:write")
    const state = readMockState()
    const newRx: PrescriptionRecord = {
      id: `rx-${Date.now()}`,
      clinicId,
      patientId: `pat-rx-${Date.now()}`,
      patientName: input.patientName.trim(),
      medication: input.medication.trim(),
      dosage: input.dosage.trim(),
      duration: input.duration.trim(),
      prescribedBy: session?.fullName ?? "Clinic Dentist",
      issuedDate: new Date().toISOString().slice(0, 10),
    }

    writeMockState({
      ...state,
      prescriptions: [newRx, ...state.prescriptions],
    })
    return newRx
  },

  async getInvoices(
    session: AuthSession | null,
    clinicId: string
  ): Promise<InvoiceRecord[]> {
    assertClinicAccess(session, clinicId, "billing:read")
    const state = readMockState()
    return state.invoices.filter((inv) => inv.clinicId === clinicId)
  },

  async recordInvoicePayment(
    session: AuthSession | null,
    clinicId: string,
    invoiceId: string
  ): Promise<InvoiceRecord> {
    assertClinicAccess(session, clinicId, "billing:write")
    const state = readMockState()
    const target = state.invoices.find(
      (inv) => inv.id === invoiceId && inv.clinicId === clinicId
    )
    if (!target) {
      throw new Error("Invoice not found in active clinic workspace.")
    }

    const updated: InvoiceRecord = {
      ...target,
      paidUsd: target.amountUsd,
      status: "PAID",
    }

    writeMockState({
      ...state,
      invoices: state.invoices.map((inv) => (inv.id === invoiceId ? updated : inv)),
    })
    return updated
  },

  async getStaffMembers(
    session: AuthSession | null,
    clinicId: string
  ): Promise<StaffMember[]> {
    assertClinicAccess(session, clinicId, "clinic:manage_staff")
    const state = readMockState()
    return state.staff.filter((s) => s.clinicId === clinicId)
  },

  async getStaffInvitations(
    session: AuthSession | null,
    clinicId: string
  ): Promise<StaffInvitation[]> {
    assertClinicAccess(session, clinicId, "clinic:manage_staff")
    const state = readMockState()
    return state.invitations.filter((inv) => inv.clinicId === clinicId)
  },

  async inviteStaffMember(
    session: AuthSession | null,
    clinicId: string,
    input: {
      fullName: string
      email: string
      role: ClinicStaffRole
      title: string
    }
  ): Promise<StaffInvitation> {
    assertClinicAccess(session, clinicId, "clinic:manage_staff")
    const state = readMockState()

    const token = `INV-${clinicId.slice(-4).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`

    const newInvitation: StaffInvitation = {
      id: `inv-${Date.now()}`,
      clinicId,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role,
      title: input.title.trim(),
      token,
      status: "PENDING",
      invitedBy: session?.fullName ?? "Clinic Admin",
      createdAt: new Date().toISOString().slice(0, 10),
    }

    writeMockState({
      ...state,
      invitations: [newInvitation, ...state.invitations],
    })
    return newInvitation
  },

  async updateStaffMember(
    session: AuthSession | null,
    clinicId: string,
    staffId: string,
    updates: {
      fullName: string
      phone: string
      role: ClinicStaffRole
      title: string
    }
  ): Promise<StaffMember> {
    assertClinicAccess(session, clinicId, "clinic:manage_staff")
    const state = readMockState()
    const target = state.staff.find(
      (s) => s.id === staffId && s.clinicId === clinicId
    )
    if (!target) {
      throw new Error("Staff member not found in active clinic.")
    }

    const updatedStaff: StaffMember = {
      ...target,
      fullName: updates.fullName.trim(),
      phone: updates.phone.trim(),
      role: updates.role,
      title: updates.title.trim(),
    }

    // Keep linked mock user membership role aligned
    const updatedUsers = state.users.map((u) => {
      if (u.email.toLowerCase() !== target.email.toLowerCase()) return u
      return {
        ...u,
        fullName: updatedStaff.fullName,
        memberships: u.memberships.map((m) =>
          m.clinicId === clinicId
            ? { ...m, role: updatedStaff.role, title: updatedStaff.title }
            : m
        ),
      }
    })

    writeMockState({
      ...state,
      staff: state.staff.map((s) => (s.id === staffId ? updatedStaff : s)),
      users: updatedUsers,
    })

    return updatedStaff
  },

  async toggleStaffStatus(
    session: AuthSession | null,
    clinicId: string,
    staffId: string
  ): Promise<StaffMember> {
    assertClinicAccess(session, clinicId, "clinic:manage_staff")
    const state = readMockState()
    const target = state.staff.find(
      (s) => s.id === staffId && s.clinicId === clinicId
    )
    if (!target) {
      throw new Error("Staff member not found in active clinic.")
    }

    if (
      session &&
      target.email.toLowerCase() === session.email.toLowerCase() &&
      target.isActive
    ) {
      throw new Error("You cannot deactivate your own active Clinic Admin session.")
    }

    const nextActive = !target.isActive
    const updatedStaff: StaffMember = { ...target, isActive: nextActive }

    const updatedUsers = state.users.map((u) => {
      if (u.email.toLowerCase() !== target.email.toLowerCase()) return u
      return {
        ...u,
        memberships: u.memberships.map((m) =>
          m.clinicId === clinicId ? { ...m, isActive: nextActive } : m
        ),
      }
    })

    writeMockState({
      ...state,
      staff: state.staff.map((s) => (s.id === staffId ? updatedStaff : s)),
      users: updatedUsers,
    })

    return updatedStaff
  },

  async getPatientPortalData(
    session: AuthSession | null,
    clinicId: string
  ): Promise<PatientPortalSnapshot> {
    assertClinicAccess(session, clinicId, "portal:view_appointments")
    if (session?.activeRole !== "PATIENT") {
      throw new Error("Patient portal data is strictly restricted to PATIENT accounts.")
    }

    const state = readMockState()
    const clinic = state.clinics.find((c) => c.id === clinicId) ?? null
    const patient =
      state.patients.find(
        (p) =>
          p.clinicId === clinicId &&
          (p.id === session.linkedPatientId ||
            p.fullName.toLowerCase() === session.fullName.toLowerCase())
      ) ?? null

    if (!patient) {
      return {
        clinic,
        patient: null,
        appointments: [],
        clinicalRecords: [],
        prescriptions: [],
        invoices: [],
      }
    }

    return {
      clinic,
      patient,
      appointments: state.appointments.filter(
        (a) =>
          a.clinicId === clinicId &&
          (a.patientId === patient.id || a.patientName === patient.fullName)
      ),
      clinicalRecords: state.clinicalRecords.filter(
        (r) =>
          r.clinicId === clinicId &&
          (r.patientId === patient.id || r.patientName === patient.fullName)
      ),
      prescriptions: state.prescriptions.filter(
        (rx) =>
          rx.clinicId === clinicId &&
          (rx.patientId === patient.id || rx.patientName === patient.fullName)
      ),
      invoices: state.invoices.filter(
        (inv) => inv.clinicId === clinicId && inv.patientName === patient.fullName
      ),
    }
  },
}
