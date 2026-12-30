export type UserRole = "CLINIC_ADMIN" | "DENTIST" | "RECEPTIONIST"

export type StaffInviteRole = Exclude<UserRole, "CLINIC_ADMIN">

export type AuthProviderType = "credentials" | "google"

export type Permission =
  | "clinic:view_overview"
  | "clinic:manage_staff"
  | "clinic:manage_settings"
  | "clinic:manage_subscription"
  | "clinic:view_reports"
  | "patients:read"
  | "patients:write"
  | "appointments:read"
  | "appointments:write"
  | "checkins:manage"
  | "treatments:read"
  | "treatments:manage"
  | "clinical:read"
  | "clinical:write"
  | "treatment_plans:read"
  | "treatment_plans:write"
  | "prescriptions:read"
  | "prescriptions:write"
  | "billing:read"
  | "billing:write"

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

export interface RoleDefinition {
  id: UserRole
  name: UserRole
  label: string
  description: string
}

export interface PermissionDefinition {
  id: Permission
  label: string
  description: string
}

export interface RolePermissionMapping {
  role: UserRole
  permission: Permission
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
  status: "ACTIVE" | "TRIAL"
  createdAt: string
  onboardingCompleted: boolean
  allowReceptionistBilling: boolean
  workingHours: string
  timezone: string
}

export interface ClinicMembership {
  id: string
  userId: string
  clinicId: string
  role: UserRole
  isActive: boolean
  title: string
  joinedAt: string
}

export interface UserAccount {
  id: string
  fullName: string
  email: string
  demoPassword: string
  isActive: boolean
  createdAt: string
}

export interface AuthAccountRecord {
  id: string
  userId: string
  provider: AuthProviderType
  providerAccountId: string
  email: string
  createdAt: string
}

export interface SessionRecord {
  sessionToken: string
  userId: string
  activeClinicId: string | null
  activeRole: UserRole
  rememberMe: boolean
  createdAt: string
  expiresAt: string
}

export interface BackendClinicLite {
  id: number
  slug: string
  name: string
}

export interface BackendRoleLite {
  id: number
  slug: string
  name: string
}

export interface BackendUserDto {
  id: number
  email: string
  name: string
  slug: string
  profile_picture?: string | null
  clinic: BackendClinicLite | null
  role: BackendRoleLite | null
  permissions: string[]
  phone: string
  specialization: string
  license_number: string
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
}

export interface LoginResponseDto {
  access: string
  refresh: string
  user: BackendUserDto
}

export interface AuthSession {
  userId: string
  fullName: string
  email: string
  slug: string
  profilePictureUrl: string | null
  phone: string
  specialization: string
  licenseNumber: string
  isActive: boolean
  isStaff: boolean
  isSuperuser: boolean
  permissions: string[]
  provider: AuthProviderType
  memberships: ClinicMembership[]
  activeClinicId: string | null
  activeRole: UserRole | null
  backendRole: BackendRoleLite | null
  clinic: ClinicWorkspace | null
}

export interface StaffMember {
  id: string
  clinicId: string
  fullName: string
  email: string
  phone: string
  role: UserRole
  title: string
  isActive: boolean
  joinedAt: string
}

export interface StaffInvitation {
  id: string
  clinicId: string
  email: string
  fullName: string
  role: StaffInviteRole
  title: string
  token: string
  status: "PENDING" | "ACCEPTED" | "REVOKED"
  invitedBy: string
  createdAt: string
  lastSentAt: string
  sentCount: number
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
  medicalHistory: string
  dentalHistory: string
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
  checkedInAt?: string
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
}

export interface TreatmentCatalogItem {
  id: string
  clinicId: string
  code: string
  name: string
  category: string
  defaultPriceUsd: number
  durationMinutes: number
  isActive: boolean
}

export type TreatmentPlanStatus = "PROPOSED" | "IN_PROGRESS" | "COMPLETED"

export interface TreatmentPlanRecord {
  id: string
  clinicId: string
  patientId: string
  patientName: string
  dentistName: string
  title: string
  proceduresSummary: string
  estimatedCostUsd: number
  status: TreatmentPlanStatus
  createdAt: string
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
  clinicEmail: string
  clinicPhone: string
  clinicAddress: string
  ownerName: string
  ownerEmail: string
  password?: string
  authProvider: AuthProviderType
  planId: SubscriptionPlanId
}

export interface ClinicRegistrationResult {
  clinic: ClinicWorkspace
  adminUser: UserAccount
  session: AuthSession
}
