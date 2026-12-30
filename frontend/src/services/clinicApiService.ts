import { apiClient } from "@/lib/apiClient"

/**
 * Real Django REST API Service (`/v1/*` via Next.js `/api/backend/*` proxy).
 *
 * Connected Django ViewSets:
 * - `/v1/patients/` (+ `/{id}/medical-history/`)
 * - `/v1/appointments/` (+ `/{id}/transition/`)
 * - `/v1/appointments/queue/` (+ `/{id}/check-in/`, `call/`, `complete/`, `leave/`)
 * - `/v1/services/`
 * - `/v1/records/visits/`, `/v1/records/tooth-records/`, `/v1/records/prescriptions/`
 * - `/v1/treatments/`, `/v1/treatments/follow-ups/` (+ `/{id}/transition/`)
 * - `/v1/billing/`, `/v1/billing/payments/`
 * - `/v1/users/staff/`, `/v1/users/roles/`, `/v1/users/invitations/`
 * - `/v1/subscriptions/plans/`, `/v1/subscriptions/`, `/v1/subscriptions/current/`
 * - `/v1/dashboard/summary/`, `/v1/dashboard/revenue/`
 */

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

function unwrapPaginated<T>(data: PaginatedResponse<T> | T[]): T[] {
  if (Array.isArray(data)) return data
  return Array.isArray(data?.results) ? data.results : []
}

async function fetchAllPages<T>(
  path: string,
  params?: Record<string, string | number | undefined>,
  maxPages = 25
): Promise<T[]> {
  const collected: T[] = []
  let page = 1

  while (page <= maxPages) {
    const res = await apiClient.get<PaginatedResponse<T> | T[]>(path, {
      params: page === 1 ? params : { ...params, page },
    })
    const payload = res.data
    if (Array.isArray(payload)) {
      collected.push(...payload)
      break
    }
    if (Array.isArray(payload?.results)) {
      collected.push(...payload.results)
    }
    if (!payload?.next) break
    page += 1
  }

  return collected
}

export interface DjangoPatientDto {
  id: number
  clinic: number
  slug: string
  patient_code: string
  first_name: string
  last_name: string
  gender: "male" | "female" | "other" | null
  date_of_birth: string | null
  phone: string
  email: string
  address: string
  emergency_contact_name: string
  emergency_contact_phone: string
  notes: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DjangoMedicalHistoryDto {
  id: number
  clinic: number
  patient: number
  type: string
  title: string
  details: string
  noted_on: string | null
  recorded_by: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type DjangoAppointmentStatus =
  | "booked"
  | "confirmed"
  | "checked_in"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show"

export interface DjangoAppointmentDto {
  id: number
  clinic: number
  slug: string
  patient: number
  dentist: number
  service: number | null
  booked_by: number | null
  type: "scheduled" | "walk_in" | "follow_up"
  status: DjangoAppointmentStatus
  starts_at: string
  ends_at: string
  reason: string
  cancel_reason: string
  created_at: string
  updated_at: string
}

export interface DjangoQueueEntryDto {
  id: number
  clinic: number
  appointment: number | null
  patient: number
  queue_date: string
  queue_number: number
  status: string
  checked_in_at: string | null
  called_at: string | null
  created_at: string
  updated_at: string
}

export interface DjangoServiceDto {
  id: number
  clinic: number
  slug: string
  name: string
  description: string
  price: string
  duration_minutes: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DjangoVisitDto {
  id: number
  clinic: number
  slug: string
  appointment: number | null
  patient: number
  dentist: number
  visit_date: string
  chief_complaint: string
  diagnosis: string
  notes: string
  created_at: string
  updated_at: string
}

export interface DjangoToothRecordDto {
  id: number
  clinic: number
  patient: number
  visit: number | null
  tooth_number: string
  surface: string
  condition: string
  notes: string
  recorded_by: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DjangoPrescriptionItemDto {
  id?: number
  medicine_name: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
}

export interface DjangoPrescriptionDto {
  id: number
  clinic: number
  slug: string
  visit: number | null
  patient: number
  dentist: number
  issued_on: string
  notes: string
  items: DjangoPrescriptionItemDto[]
  created_at: string
  updated_at: string
}

export type DjangoTreatmentStatus =
  | "planned"
  | "in_progress"
  | "completed"
  | "cancelled"

export interface DjangoTreatmentDto {
  id: number
  clinic: number
  slug: string
  patient: number
  visit: number | null
  service: number
  dentist: number
  tooth_number: string
  status: DjangoTreatmentStatus
  cost: string
  planned_on: string | null
  completed_on: string | null
  notes: string
  followup_advice: string
  created_at: string
  updated_at: string
}

export interface DjangoFollowUpDto {
  id: number
  clinic: number
  visit: number | null
  patient: number
  suggested_by: number | null
  appointment: number | null
  suggested_date: string
  reason: string
  status: string
  created_at: string
  updated_at: string
}

export const clinicApiService = {
  // Patients
  async getPatients(search?: string): Promise<DjangoPatientDto[]> {
    return fetchAllPages<DjangoPatientDto>(
      "/patients",
      search ? { search } : undefined
    )
  },

  async createPatient(input: {
    first_name: string
    last_name?: string
    phone?: string
    email?: string
    date_of_birth?: string | null
    gender?: "male" | "female" | "other" | null
    address?: string
    notes?: string
  }): Promise<DjangoPatientDto> {
    const res = await apiClient.post<DjangoPatientDto>("/patients", input)
    return res.data
  },

  async updatePatient(
    patientId: number,
    updates: Partial<{
      first_name: string
      last_name: string
      phone: string
      email: string
      address: string
      notes: string
      is_active: boolean
    }>
  ): Promise<DjangoPatientDto> {
    const res = await apiClient.patch<DjangoPatientDto>(
      `/patients/${patientId}`,
      updates
    )
    return res.data
  },

  async getPatientMedicalHistory(
    patientId: number
  ): Promise<DjangoMedicalHistoryDto[]> {
    const res = await apiClient.get<DjangoMedicalHistoryDto[]>(
      `/patients/${patientId}/medical-history`
    )
    return Array.isArray(res.data) ? res.data : []
  },

  async createPatientMedicalHistory(
    patientId: number,
    input: {
      type: string
      title: string
      details?: string
      noted_on?: string | null
    }
  ): Promise<DjangoMedicalHistoryDto> {
    const res = await apiClient.post<DjangoMedicalHistoryDto>(
      `/patients/${patientId}/medical-history`,
      input
    )
    return res.data
  },

  // Appointments & Queue
  async getAppointments(params?: {
    status?: string
    date?: string
    patient?: number
    dentist?: number
  }): Promise<DjangoAppointmentDto[]> {
    const res = await apiClient.get<
      PaginatedResponse<DjangoAppointmentDto> | DjangoAppointmentDto[]
    >("/appointments", { params })
    return unwrapPaginated(res.data)
  },

  async createAppointment(input: {
    patient: number
    dentist: number
    service?: number | null
    type?: "scheduled" | "walk_in" | "follow_up"
    starts_at: string
    ends_at?: string
    reason?: string
  }): Promise<DjangoAppointmentDto> {
    const res = await apiClient.post<DjangoAppointmentDto>("/appointments", input)
    return res.data
  },

  async transitionAppointment(
    appointmentId: number,
    status: DjangoAppointmentStatus,
    cancel_reason?: string
  ): Promise<DjangoAppointmentDto> {
    const res = await apiClient.post<DjangoAppointmentDto>(
      `/appointments/${appointmentId}/transition`,
      { status, cancel_reason }
    )
    return res.data
  },

  async getQueueEntries(date?: string): Promise<DjangoQueueEntryDto[]> {
    const res = await apiClient.get<
      PaginatedResponse<DjangoQueueEntryDto> | DjangoQueueEntryDto[]
    >("/appointments/queue", { params: date ? { date } : undefined })
    return unwrapPaginated(res.data)
  },

  async createQueueEntry(input: {
    patient: number
    appointment?: number | null
    queue_date?: string
  }): Promise<DjangoQueueEntryDto> {
    const res = await apiClient.post<DjangoQueueEntryDto>(
      "/appointments/queue",
      input
    )
    return res.data
  },

  async transitionQueueEntry(
    entryId: number,
    action: "check-in" | "call" | "complete" | "leave"
  ): Promise<DjangoQueueEntryDto> {
    const res = await apiClient.post<DjangoQueueEntryDto>(
      `/appointments/queue/${entryId}/${action}`
    )
    return res.data
  },

  // Services catalog
  async getServices(): Promise<DjangoServiceDto[]> {
    return fetchAllPages<DjangoServiceDto>("/services")
  },

  async createService(input: {
    name: string
    description?: string
    price: string
    duration_minutes: number
  }): Promise<DjangoServiceDto> {
    const res = await apiClient.post<DjangoServiceDto>("/services", input)
    return res.data
  },

  async updateService(
    serviceId: number,
    updates: Partial<{
      name: string
      description: string
      price: string
      duration_minutes: number
      is_active: boolean
    }>
  ): Promise<DjangoServiceDto> {
    const res = await apiClient.patch<DjangoServiceDto>(
      `/services/${serviceId}`,
      updates
    )
    return res.data
  },

  // Clinical Records (Visits, Tooth Records, Prescriptions)
  async getVisits(params?: {
    patient?: number
    dentist?: number
    date?: string
  }): Promise<DjangoVisitDto[]> {
    return fetchAllPages<DjangoVisitDto>("/records/visits", params)
  },

  async createVisit(input: {
    patient: number
    dentist: number
    appointment?: number | null
    visit_date: string
    chief_complaint?: string
    diagnosis?: string
    notes?: string
  }): Promise<DjangoVisitDto> {
    const res = await apiClient.post<DjangoVisitDto>("/records/visits", input)
    return res.data
  },

  async getToothRecords(params?: {
    patient?: number
    visit?: number
    tooth_number?: number
  }): Promise<DjangoToothRecordDto[]> {
    return fetchAllPages<DjangoToothRecordDto>("/records/tooth-records", params)
  },

  async createToothRecord(input: {
    patient: number
    visit?: number | null
    tooth_number: string
    surface?: string | null
    condition: string
    notes?: string
  }): Promise<DjangoToothRecordDto> {
    const res = await apiClient.post<DjangoToothRecordDto>(
      "/records/tooth-records",
      input
    )
    return res.data
  },

  async updateToothRecord(
    recordId: number,
    updates: Partial<{
      visit: number | null
      tooth_number: string
      surface: string | null
      condition: string
      notes: string
      is_active: boolean
    }>
  ): Promise<DjangoToothRecordDto> {
    const res = await apiClient.patch<DjangoToothRecordDto>(
      `/records/tooth-records/${recordId}`,
      updates
    )
    return res.data
  },

  async deleteToothRecord(recordId: number): Promise<void> {
    await apiClient.delete(`/records/tooth-records/${recordId}`)
  },

  async getPrescriptions(): Promise<DjangoPrescriptionDto[]> {
    const res = await apiClient.get<
      PaginatedResponse<DjangoPrescriptionDto> | DjangoPrescriptionDto[]
    >("/records/prescriptions")
    return unwrapPaginated(res.data)
  },

  async createPrescription(input: {
    patient: number
    dentist: number
    visit?: number | null
    issued_on: string
    notes?: string
    items: DjangoPrescriptionItemDto[]
  }): Promise<DjangoPrescriptionDto> {
    const res = await apiClient.post<DjangoPrescriptionDto>(
      "/records/prescriptions",
      input
    )
    return res.data
  },

  // Treatments & Follow-Ups
  async getTreatments(params?: {
    patient?: number
    dentist?: number
    status?: string
  }): Promise<DjangoTreatmentDto[]> {
    return fetchAllPages<DjangoTreatmentDto>("/treatments", params)
  },

  async createTreatment(input: {
    patient: number
    service: number
    dentist: number
    visit?: number | null
    tooth_number?: string
    status?: DjangoTreatmentStatus
    cost?: string
    planned_on?: string | null
    completed_on?: string | null
    notes?: string
    followup_advice?: string
  }): Promise<DjangoTreatmentDto> {
    const res = await apiClient.post<DjangoTreatmentDto>("/treatments", input)
    return res.data
  },

  async updateTreatment(
    treatmentId: number,
    updates: Partial<{
      visit: number | null
      service: number
      dentist: number
      tooth_number: string
      status: DjangoTreatmentStatus
      cost: string
      planned_on: string | null
      completed_on: string | null
      notes: string
      followup_advice: string
    }>
  ): Promise<DjangoTreatmentDto> {
    const res = await apiClient.patch<DjangoTreatmentDto>(
      `/treatments/${treatmentId}`,
      updates
    )
    return res.data
  },

  async deleteTreatment(treatmentId: number): Promise<void> {
    await apiClient.delete(`/treatments/${treatmentId}`)
  },

  async getFollowUps(params?: { status?: string }): Promise<DjangoFollowUpDto[]> {
    return fetchAllPages<DjangoFollowUpDto>("/treatments/follow-ups", params)
  },

  async createFollowUp(input: {
    patient: number
    visit?: number | null
    suggested_date: string
    reason: string
  }): Promise<DjangoFollowUpDto> {
    const res = await apiClient.post<DjangoFollowUpDto>(
      "/treatments/follow-ups",
      input
    )
    return res.data
  },

  // Billing (Invoices & Payments)
  async getInvoices(params?: {
    status?: string
    patient?: number
    visit?: number
    search?: string
    from?: string
    to?: string
    ordering?: string
  }): Promise<DjangoInvoiceDto[]> {
    return fetchAllPages<DjangoInvoiceDto>("/billing", params)
  },

  async getInvoice(invoiceId: number): Promise<DjangoInvoiceDto> {
    const res = await apiClient.get<DjangoInvoiceDto>(`/billing/${invoiceId}`)
    return res.data
  },

  async createInvoice(
    input: DjangoCreateInvoiceInput
  ): Promise<DjangoInvoiceDto> {
    const res = await apiClient.post<DjangoInvoiceDto>("/billing", input)
    return res.data
  },

  async updateInvoice(
    invoiceId: number,
    updates: DjangoUpdateInvoiceInput
  ): Promise<DjangoInvoiceDto> {
    const res = await apiClient.patch<DjangoInvoiceDto>(
      `/billing/${invoiceId}`,
      updates
    )
    return res.data
  },

  async issueInvoice(invoiceId: number): Promise<DjangoInvoiceDto> {
    const res = await apiClient.post<DjangoInvoiceDto>(
      `/billing/${invoiceId}/issue`
    )
    return res.data
  },

  async cancelInvoice(invoiceId: number): Promise<DjangoInvoiceDto> {
    const res = await apiClient.post<DjangoInvoiceDto>(
      `/billing/${invoiceId}/cancel`
    )
    return res.data
  },

  async getPayments(
    paramsOrInvoiceId?:
      | number
      | {
          invoice?: number
          status?: string
          method?: string
          ordering?: string
        }
  ): Promise<DjangoPaymentDto[]> {
    const params =
      typeof paramsOrInvoiceId === "number"
        ? { invoice: paramsOrInvoiceId }
        : paramsOrInvoiceId
    return fetchAllPages<DjangoPaymentDto>("/billing/payments", params)
  },

  async createPayment(input: {
    invoice: number
    amount: string
    method: DjangoPaymentMethod
    reference?: string
    paid_at?: string
    notes?: string
  }): Promise<DjangoPaymentDto> {
    const res = await apiClient.post<DjangoPaymentDto>("/billing/payments", input)
    return res.data
  },

  async voidPayment(paymentId: number): Promise<DjangoPaymentDto> {
    const res = await apiClient.post<DjangoPaymentDto>(
      `/billing/payments/${paymentId}/void`
    )
    return res.data
  },

  async refundPayment(paymentId: number): Promise<DjangoPaymentDto> {
    const res = await apiClient.post<DjangoPaymentDto>(
      `/billing/payments/${paymentId}/refund`
    )
    return res.data
  },

  // Staff, Roles & Invitations
  async getStaff(): Promise<DjangoStaffDto[]> {
    const res = await apiClient.get<
      PaginatedResponse<DjangoStaffDto> | DjangoStaffDto[]
    >("/users/staff")
    return unwrapPaginated(res.data)
  },

  async getRoles(): Promise<DjangoRoleDto[]> {
    const res = await apiClient.get<
      PaginatedResponse<DjangoRoleDto> | DjangoRoleDto[]
    >("/users/roles")
    return unwrapPaginated(res.data)
  },

  async getInvitations(): Promise<DjangoInvitationDto[]> {
    const res = await apiClient.get<
      PaginatedResponse<DjangoInvitationDto> | DjangoInvitationDto[]
    >("/users/invitations")
    return unwrapPaginated(res.data)
  },

  async createInvitation(input: {
    email: string
    name?: string
    role: number
  }): Promise<DjangoInvitationDto> {
    const res = await apiClient.post<DjangoInvitationDto>(
      "/users/invitations",
      input
    )
    return res.data
  },

  async resendInvitation(invitationId: number): Promise<DjangoInvitationDto> {
    const res = await apiClient.post<DjangoInvitationDto>(
      `/users/invitations/${invitationId}/resend`
    )
    return res.data
  },

  async revokeInvitation(invitationId: number): Promise<void> {
    await apiClient.post(`/users/invitations/${invitationId}/revoke`)
  },

  async toggleStaffActive(staffId: number, isActive: boolean): Promise<DjangoStaffDto> {
    const res = await apiClient.patch<DjangoStaffDto>(`/users/staff/${staffId}`, {
      is_active: isActive,
    })
    return res.data
  },

  async updateStaffProfilePicture(
    staffId: number,
    file: File | null
  ): Promise<DjangoStaffDto> {
    if (file instanceof File) {
      const formData = new FormData()
      formData.append("profile_picture", file)
      const res = await apiClient.patch<DjangoStaffDto>(
        `/users/staff/${staffId}`,
        formData
      )
      return res.data
    }
    const res = await apiClient.patch<DjangoStaffDto>(`/users/staff/${staffId}`, {
      profile_picture: null,
    })
    return res.data
  },

  // Subscriptions & Plans
  async getSubscriptionPlans(): Promise<DjangoPlanDto[]> {
    const res = await apiClient.get<
      PaginatedResponse<DjangoPlanDto> | DjangoPlanDto[]
    >("/subscriptions/plans")
    return unwrapPaginated(res.data)
  },

  async getCurrentSubscription(): Promise<DjangoSubscriptionDto | null> {
    const res = await apiClient.get<DjangoSubscriptionDto | null>(
      "/subscriptions/current"
    )
    return res.data ?? null
  },

  // Dashboard Summary
  async getDashboardSummary(): Promise<DjangoDashboardSummaryDto> {
    const res = await apiClient.get<DjangoDashboardSummaryDto>(
      "/dashboard/summary"
    )
    return res.data
  },
}

export type DjangoInvoiceStatus =
  | "draft"
  | "issued"
  | "partially_paid"
  | "paid"
  | "overdue"
  | "cancelled"
  | "refunded"

export interface DjangoInvoiceItemInput {
  treatment?: number | null
  service?: number | null
  description?: string
  quantity?: number
  unit_price?: string
}

export interface DjangoCreateInvoiceInput {
  patient: number
  visit?: number | null
  issued_on?: string
  due_on?: string | null
  discount?: string
  tax?: string
  notes?: string
  items?: DjangoInvoiceItemInput[]
}

export type DjangoUpdateInvoiceInput = Partial<DjangoCreateInvoiceInput>

export interface DjangoInvoiceItemDto {
  id: number
  treatment: number | null
  service: number | null
  description: string
  quantity: number
  unit_price: string
  line_total: string
}

export interface DjangoInvoiceDto {
  id: number
  clinic: number
  slug: string
  invoice_number: string
  patient: number
  visit: number | null
  created_by: number | null
  issued_on: string
  due_on: string | null
  subtotal: string
  discount: string
  tax: string
  total: string
  paid_amount: string
  balance: string
  status: DjangoInvoiceStatus | string
  notes: string
  items: DjangoInvoiceItemDto[]
  created_at: string
  updated_at: string
}

export type DjangoPaymentMethod =
  | "cash"
  | "card"
  | "bank_transfer"
  | "mobile_wallet"
  | "other"

export type DjangoPaymentStatus = "completed" | "refunded" | "void"

export interface DjangoPaymentDto {
  id: number
  clinic: number
  invoice: number
  receipt_number: string
  amount: string
  method: DjangoPaymentMethod
  reference: string
  status: DjangoPaymentStatus | string
  paid_at: string
  received_by: number | null
  notes: string
  created_at: string
  updated_at: string
}

export interface DjangoRoleDto {
  id: number
  slug: string
  name: string
  description: string
  permissions: string[]
}

export interface DjangoStaffDto {
  id: number
  email: string
  name: string
  slug: string
  profile_picture?: string | null
  role: number
  permissions: string[]
  phone: string
  specialization: string
  license_number: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DjangoInvitationDto {
  id: number
  email: string
  name: string
  role: number
  status: string
  token: string
  expires_at: string
  accepted_at: string | null
  created_at: string
  updated_at: string
}

export interface DjangoPlanDto {
  id: number
  slug: string
  name: string
  description: string
  price_monthly: string
  price_yearly: string
  max_staff: number
  max_patients: number
  max_visits_per_month: number
  sms_enabled: boolean
  followup_reminders: boolean
  inventory_enabled: boolean
  staff_alerts_enabled: boolean
  dashboard_level: string
  reports_level: string
  backup_frequency: string
  support_level: string
  is_active: boolean
}

export interface DjangoSubscriptionDto {
  id: number
  clinic: number
  plan: DjangoPlanDto
  billing_cycle: "monthly" | "yearly"
  price_paid: string
  starts_on: string
  ends_on: string
  status: string
  created_at: string
  updated_at: string
}

export interface DjangoDashboardSummaryDto {
  date: string
  plan: {
    dashboard_level: string
    reports_level: string
  }
  appointments_today: number
  appointments_completed_today: number
  patients_seen_today: number
  total_active_patients: number
  queue_waiting: number
  low_stock_items: number
  unread_notifications: number
  revenue_today: string | null
  revenue_month: string | null
  outstanding_balance: string | null
}
