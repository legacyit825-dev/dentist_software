export type UserRole =
  | "SUPER_ADMIN"
  | "CLINIC_ADMIN"
  | "DENTIST"
  | "RECEPTIONIST"
  | "DENTAL_ASSISTANT"
  | "ACCOUNTANT"
  | "PATIENT"

export type ClinicStaffRole = Exclude<UserRole, "SUPER_ADMIN" | "PATIENT">

export type LoginPortalScope = "platform" | "clinic" | "patient"

export type Permission =
  | "platform:view_overview"
  | "platform:manage_clinics"
  | "clinic:view_overview"
  | "clinic:manage_staff"
  | "clinic:manage_settings"
  | "patients:read"
  | "patients:write"
  | "appointments:read"
  | "appointments:write"
  | "clinical:read"
  | "clinical:write"
  | "prescriptions:read"
  | "prescriptions:write"
  | "billing:read"
  | "billing:write"
  | "portal:view_appointments"
  | "portal:view_records"
  | "portal:view_billing"

export type SubscriptionPlanId = "starter" | "professional" | "enterprise"

export interface SubscriptionPlan {
  id: SubscriptionPlanId
  name: string
  monthlyPriceUsd: number
  description: string
  maxStaff: number
  maxPatients: number
  features: string[]
}

export interface ClinicWorkspace {
  id: string
  name: string
  slug: string
  city: string
  address: string
  phone: string
  email: string
  planId: SubscriptionPlanId
  status: "ACTIVE" | "TRIAL" | "SUSPENDED"
  createdAt: string
}

export interface ClinicMembership {
  clinicId: string
  role: Exclude<UserRole, "SUPER_ADMIN">
  isActive: boolean
  title: string
}

export interface UserAccount {
  id: string
  fullName: string
  email: string
  /**
   * Demo-only password string for simulated frontend login.
   * Never store or compare plaintext passwords on the client in production.
   */
  demoPassword: string
  platformRole?: "SUPER_ADMIN"
  linkedPatientId?: string
  memberships: ClinicMembership[]
  isActive: boolean
}

export interface AuthSession {
  userId: string
  fullName: string
  email: string
  platformRole?: "SUPER_ADMIN"
  linkedPatientId?: string
  memberships: ClinicMembership[]
  activeClinicId: string | null
  activeRole: UserRole
  rememberMe: boolean
  isSimulated: true
}

export interface StaffMember {
  id: string
  clinicId: string
  fullName: string
  email: string
  phone: string
  role: ClinicStaffRole
  title: string
  isActive: boolean
  joinedAt: string
}

export interface StaffInvitation {
  id: string
  clinicId: string
  email: string
  fullName: string
  role: ClinicStaffRole
  title: string
  token: string
  status: "PENDING" | "ACCEPTED"
  invitedBy: string
  createdAt: string
}

export interface PatientRecord {
  id: string
  clinicId: string
  patientCode: string
  fullName: string
  phone: string
  email: string
  dateOfBirth: string
  lastVisit: string
  assignedDentist: string
  status: "ACTIVE" | "FOLLOW_UP"
}

export type AppointmentStatus =
  | "SCHEDULED"
  | "CHECKED_IN"
  | "IN_CHAIR"
  | "COMPLETED"
  | "CANCELLED"

export interface AppointmentRecord {
  id: string
  clinicId: string
  patientId: string
  patientName: string
  dentistName: string
  treatmentType: string
  date: string
  time: string
  room: string
  status: AppointmentStatus
}

export interface DentalRecordEntry {
  id: string
  clinicId: string
  patientId: string
  patientName: string
  toothNotation: string
  diagnosis: string
  treatmentPerformed: string
  clinicalNote: string
  dentistName: string
  recordedAt: string
  prepStatus: "PENDING_PREP" | "CHART_UPDATED" | "COMPLETED"
}

export interface PrescriptionRecord {
  id: string
  clinicId: string
  patientId: string
  patientName: string
  medication: string
  dosage: string
  duration: string
  prescribedBy: string
  issuedDate: string
}

export type InvoiceStatus = "PAID" | "PENDING" | "OVERDUE"

export interface InvoiceRecord {
  id: string
  clinicId: string
  invoiceNumber: string
  patientName: string
  serviceSummary: string
  amountUsd: number
  paidUsd: number
  dueDate: string
  status: InvoiceStatus
}

export interface ClinicRegistrationPayload {
  clinicName: string
  ownerName: string
  email: string
  phone: string
  address: string
  password: string
  planId: SubscriptionPlanId
}

export interface ClinicRegistrationResult {
  clinic: ClinicWorkspace
  adminUser: UserAccount
  session: AuthSession
}
