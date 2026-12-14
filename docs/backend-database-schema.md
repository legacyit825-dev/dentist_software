# Backend Database Schema & Requirements

This document defines the backend database tables, relationships, enums, indexes, and API mappings required to replace the simulated frontend mock store (`frontend/src/services/mockStore.ts`) with a persistent multi-tenant backend.

All table requirements are derived directly from the existing frontend contracts in:
- `frontend/src/types/saas.ts`
- `frontend/src/services/authService.ts`
- `frontend/src/services/clinicApiService.ts`
- `frontend/src/services/mockStore.ts`
- `frontend/src/config/roles.ts`
- `frontend/src/config/pricing.ts`
- `frontend/src/data/clinicData.ts`
- `frontend/src/components/shared/AppointmentDialog.tsx`

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    subscription_plans ||--o{ clinics : "selected by"
    subscription_plans ||--o{ clinic_subscriptions : "subscribed via"
    clinics ||--o{ clinic_subscriptions : "has"
    clinics ||--o{ clinic_memberships : "has"
    users ||--o{ clinic_memberships : "belongs to"
    clinics ||--o{ staff_invitations : "sends"
    users ||--o{ staff_invitations : "invited by"
    users ||--o{ password_reset_tokens : "requests"
    users ||--o{ user_sessions : "opens"
    clinics ||--o{ patients : "owns"
    users ||--o| patients : "portal account"
    clinics ||--o{ appointments : "schedules"
    patients ||--o{ appointments : "books"
    clinics ||--o{ appointment_requests : "receives"
    clinics ||--o{ dental_records : "stores"
    patients ||--o{ dental_records : "has"
    appointments ||--o{ dental_records : "produces"
    clinics ||--o{ prescriptions : "issues"
    patients ||--o{ prescriptions : "receives"
    dental_records ||--o{ prescriptions : "links"
    clinics ||--o{ invoices : "bills"
    patients ||--o{ invoices : "owes"
    invoices ||--o{ invoice_payments : "settled by"
```

---

## 2. Enums / Domain Value Sets

| Enum Name | Allowed Values | Frontend Source |
| :--- | :--- | :--- |
| `subscription_plan_id` | `starter`, `professional`, `enterprise` | `SubscriptionPlanId` |
| `billing_cycle` | `monthly`, `annual` | `BillingCycle` |
| `clinic_status` | `ACTIVE`, `TRIAL`, `SUSPENDED` | `ClinicWorkspace.status` |
| `user_role` | `SUPER_ADMIN`, `CLINIC_ADMIN`, `DENTIST`, `RECEPTIONIST`, `DENTAL_ASSISTANT`, `ACCOUNTANT`, `PATIENT` | `UserRole` |
| `clinic_role` | `CLINIC_ADMIN`, `DENTIST`, `RECEPTIONIST`, `DENTAL_ASSISTANT`, `ACCOUNTANT`, `PATIENT` | `ClinicMembership.role` |
| `staff_role` | `CLINIC_ADMIN`, `DENTIST`, `RECEPTIONIST`, `DENTAL_ASSISTANT`, `ACCOUNTANT` | `ClinicStaffRole` |
| `invitation_status` | `PENDING`, `ACCEPTED`, `EXPIRED`, `REVOKED` | `StaffInvitation.status` |
| `patient_status` | `ACTIVE`, `FOLLOW_UP` | `PatientRecord.status` |
| `appointment_status` | `SCHEDULED`, `CHECKED_IN`, `IN_CHAIR`, `COMPLETED`, `CANCELLED` | `AppointmentStatus` |
| `prep_status` | `PENDING_PREP`, `CHART_UPDATED`, `COMPLETED` | `DentalRecordEntry.prepStatus` |
| `invoice_status` | `PAID`, `PENDING`, `OVERDUE` | `InvoiceStatus` |
| `appointment_request_status` | `PENDING`, `CONFIRMED`, `DECLINED` | `AppointmentDialog.tsx` |

---

## 3. Required Backend Tables

### 3.1 Platform & Subscription Tables

#### `subscription_plans`
Stores SaaS plans shown on the marketing pricing page, clinic registration flow, and Super Admin dashboard.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(32)` | `PRIMARY KEY` | `starter`, `professional`, `enterprise` |
| `name` | `VARCHAR(100)` | `NOT NULL` | Display name |
| `description` | `TEXT` | `NOT NULL` | Plan summary |
| `monthly_price_cents` | `INTEGER` | `NOT NULL` | e.g. `7900` for `$79/mo` |
| `annual_monthly_price_cents` | `INTEGER` | `NOT NULL` | e.g. `6400` for `$64/mo` billed annually |
| `max_staff` | `INTEGER` | `NOT NULL` | Staff seat limit (`6`, `25`, `100`) |
| `max_patients` | `INTEGER` | `NOT NULL` | Patient limit (`1000`, `10000`, `50000`) |
| `features` | `JSONB` | `NOT NULL DEFAULT '[]'` | Feature bullet points & comparison flags |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Toggle plan visibility |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### `clinics`
Represents each tenant dental clinic workspace (`ClinicWorkspace`).

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | Tenant identifier (`clinicId`) |
| `name` | `VARCHAR(160)` | `NOT NULL` | Clinic name |
| `slug` | `VARCHAR(160)` | `NOT NULL UNIQUE` | URL-safe tenant slug |
| `city` | `VARCHAR(120)` | `NOT NULL` | Derived or provided city/region |
| `address` | `TEXT` | `NOT NULL` | Full street address |
| `phone` | `VARCHAR(40)` | `NOT NULL` | Clinic contact phone |
| `email` | `VARCHAR(255)` | `NOT NULL` | Clinic primary email |
| `plan_id` | `VARCHAR(32)` | `NOT NULL REFERENCES subscription_plans(id)` | Active plan |
| `status` | `clinic_status` | `NOT NULL DEFAULT 'ACTIVE'` | `ACTIVE`, `TRIAL`, `SUSPENDED` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### `clinic_subscriptions` *(Recommended)*
Tracks billing cycle and subscription status history per clinic.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | |
| `plan_id` | `VARCHAR(32)` | `NOT NULL REFERENCES subscription_plans(id)` | |
| `billing_cycle` | `billing_cycle` | `NOT NULL DEFAULT 'monthly'` | `monthly` or `annual` |
| `status` | `VARCHAR(32)` | `NOT NULL DEFAULT 'ACTIVE'` | `ACTIVE`, `TRIALING`, `PAST_DUE`, `CANCELLED` |
| `current_period_start` | `TIMESTAMPTZ` | `NOT NULL` | |
| `current_period_end` | `TIMESTAMPTZ` | `NOT NULL` | |
| `external_subscription_id` | `VARCHAR(255)` | `NULL` | Payment provider ID (e.g. Stripe) |

---

### 3.2 Authentication, Users & RBAC Tables

#### `users`
Global user identity table (`UserAccount`). Replaces `demoPassword` with a secure `password_hash`.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `full_name` | `VARCHAR(160)` | `NOT NULL` | |
| `email` | `VARCHAR(255)` | `NOT NULL UNIQUE` | Normalized lowercase email |
| `password_hash` | `TEXT` | `NOT NULL` | Argon2id or bcrypt hash |
| `platform_role` | `VARCHAR(32)` | `NULL CHECK (platform_role IN ('SUPER_ADMIN'))` | Only set for platform super admins |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Account-level activation |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### `clinic_memberships`
Maps users to one or more clinic tenants (`ClinicMembership` & `StaffMember`). Supports multi-clinic switching (`/select-clinic`) and patient portal users.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | |
| `role` | `clinic_role` | `NOT NULL` | Never `SUPER_ADMIN` |
| `title` | `VARCHAR(120)` | `NOT NULL` | Job title or `"Registered Patient"` |
| `phone` | `VARCHAR(40)` | `NULL` | Staff contact phone |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Per-clinic activation (`toggleStaffStatus`) |
| `joined_at` | `DATE` | `NOT NULL DEFAULT CURRENT_DATE` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

- **Unique Constraint:** `(user_id, clinic_id)`
- **Index:** `(clinic_id, role, is_active)`

#### `staff_invitations`
Handles clinic staff invite tokens and onboarding (`StaffInvitation`, `/activate-account`).

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | |
| `email` | `VARCHAR(255)` | `NOT NULL` | Normalized lowercase invitee email |
| `full_name` | `VARCHAR(160)` | `NOT NULL` | |
| `role` | `staff_role` | `NOT NULL` | Only `ClinicStaffRole` values |
| `title` | `VARCHAR(120)` | `NOT NULL` | |
| `token_hash` | `TEXT` | `NOT NULL UNIQUE` | Hash of emailed invitation token |
| `status` | `invitation_status` | `NOT NULL DEFAULT 'PENDING'` | `PENDING`, `ACCEPTED`, `EXPIRED`, `REVOKED` |
| `invited_by_user_id` | `UUID` | `NOT NULL REFERENCES users(id)` | |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `accepted_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

- **Index:** `(clinic_id, status)`

#### `password_reset_tokens`
Supports `requestPasswordReset` and `resetPassword` (`/forgot-password`).

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | |
| `token_hash` | `TEXT` | `NOT NULL UNIQUE` | Hash of reset token |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `used_at` | `TIMESTAMPTZ` | `NULL` | Prevents token reuse |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### `user_sessions`
Tracks active sessions, refresh tokens, `rememberMe`, and `activeClinicId`.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | |
| `active_clinic_id` | `UUID` | `NULL REFERENCES clinics(id) ON DELETE SET NULL` | Current selected workspace |
| `refresh_token_hash` | `TEXT` | `NOT NULL UNIQUE` | |
| `remember_me` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Controls session TTL |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | |
| `revoked_at` | `TIMESTAMPTZ` | `NULL` | Set on logout |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

---

### 3.3 Clinic Operations & Clinical Tables *(Tenant-Scoped)*

#### `patients`
Patient directory (`PatientRecord`). Replaces `UserAccount.linkedPatientId` with an optional `user_id` foreign key on the patient record.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | Tenant scope |
| `user_id` | `UUID` | `NULL REFERENCES users(id) ON DELETE SET NULL` | Linked Patient Portal login |
| `patient_code` | `VARCHAR(32)` | `NOT NULL` | e.g. `HV-1042`, `OK-2011` |
| `full_name` | `VARCHAR(160)` | `NOT NULL` | |
| `phone` | `VARCHAR(40)` | `NOT NULL` | |
| `email` | `VARCHAR(255)` | `NULL` | |
| `date_of_birth` | `DATE` | `NOT NULL` | |
| `last_visit` | `DATE` | `NULL` | |
| `assigned_dentist_id` | `UUID` | `NULL REFERENCES users(id) ON DELETE SET NULL` | Replaces `assignedDentist` string |
| `status` | `patient_status` | `NOT NULL DEFAULT 'ACTIVE'` | `ACTIVE`, `FOLLOW_UP` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

- **Unique Constraints:** `(clinic_id, patient_code)`, `(clinic_id, user_id)` (partial unique where `user_id IS NOT NULL`)
- **Index:** `(clinic_id, full_name)`

#### `appointments`
Clinic appointment schedule and chair queue (`AppointmentRecord`).

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | Tenant scope |
| `patient_id` | `UUID` | `NOT NULL REFERENCES patients(id) ON DELETE CASCADE` | |
| `dentist_id` | `UUID` | `NOT NULL REFERENCES users(id)` | Replaces `dentistName` string |
| `treatment_type` | `VARCHAR(200)` | `NOT NULL` | |
| `appointment_date` | `DATE` | `NOT NULL` | |
| `appointment_time` | `TIME` | `NOT NULL` | Or combine into `starts_at`/`ends_at` `TIMESTAMPTZ` |
| `room` | `VARCHAR(64)` | `NOT NULL DEFAULT 'Suite 1'` | Chair/suite name |
| `status` | `appointment_status` | `NOT NULL DEFAULT 'SCHEDULED'` | `SCHEDULED`, `CHECKED_IN`, `IN_CHAIR`, `COMPLETED`, `CANCELLED` |
| `notes` | `TEXT` | `NULL` | Optional booking/visit notes |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

- **Index:** `(clinic_id, appointment_date, status)`, `(clinic_id, patient_id)`

#### `appointment_requests`
Stores unauthenticated public booking requests from `AppointmentDialog.tsx` before staff confirms and converts them into a `patients` + `appointments` record.

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | Target clinic |
| `full_name` | `VARCHAR(160)` | `NOT NULL` | |
| `phone` | `VARCHAR(40)` | `NOT NULL` | |
| `email` | `VARCHAR(255)` | `NOT NULL` | |
| `service_id` | `VARCHAR(64)` | `NOT NULL` | e.g. `general-dentistry`, `root-canal` |
| `preferred_dentist_id` | `UUID` | `NULL REFERENCES users(id)` | Nullable (`"none"` = no preference) |
| `preferred_date` | `DATE` | `NULL` | |
| `notes` | `TEXT` | `NULL` | |
| `status` | `appointment_request_status` | `NOT NULL DEFAULT 'PENDING'` | `PENDING`, `CONFIRMED`, `DECLINED` |
| `converted_appointment_id` | `UUID` | `NULL REFERENCES appointments(id)` | Linked once scheduled |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### `dental_records`
Dental chart entries, diagnoses, treatments, and chairside prep state (`DentalRecordEntry`).

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | Tenant scope |
| `patient_id` | `UUID` | `NOT NULL REFERENCES patients(id) ON DELETE CASCADE` | |
| `appointment_id` | `UUID` | `NULL REFERENCES appointments(id) ON DELETE SET NULL` | Optional visit link |
| `dentist_id` | `UUID` | `NOT NULL REFERENCES users(id)` | Recording clinician |
| `tooth_notation` | `VARCHAR(120)` | `NOT NULL` | e.g. `#19 (Lower Left First Molar)` |
| `diagnosis` | `TEXT` | `NOT NULL` | |
| `treatment_performed` | `TEXT` | `NOT NULL` | |
| `clinical_note` | `TEXT` | `NOT NULL` | |
| `prep_status` | `prep_status` | `NOT NULL DEFAULT 'CHART_UPDATED'` | `PENDING_PREP`, `CHART_UPDATED`, `COMPLETED` |
| `recorded_at` | `DATE` | `NOT NULL DEFAULT CURRENT_DATE` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

- **Index:** `(clinic_id, patient_id, recorded_at DESC)`

#### `prescriptions`
Issued patient prescriptions (`PrescriptionRecord`).

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | Tenant scope |
| `patient_id` | `UUID` | `NOT NULL REFERENCES patients(id) ON DELETE CASCADE` | |
| `clinical_record_id` | `UUID` | `NULL REFERENCES dental_records(id) ON DELETE SET NULL` | Optional link to chart entry |
| `prescribed_by_id` | `UUID` | `NOT NULL REFERENCES users(id)` | Prescribing dentist |
| `medication` | `VARCHAR(200)` | `NOT NULL` | |
| `dosage` | `VARCHAR(255)` | `NOT NULL` | |
| `duration` | `VARCHAR(100)` | `NOT NULL` | |
| `issued_date` | `DATE` | `NOT NULL DEFAULT CURRENT_DATE` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

- **Index:** `(clinic_id, patient_id, issued_date DESC)`

---

### 3.4 Billing & Payment Tables *(Tenant-Scoped)*

#### `invoices`
Clinic patient invoices (`InvoiceRecord`).

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | Tenant scope |
| `patient_id` | `UUID` | `NOT NULL REFERENCES patients(id) ON DELETE CASCADE` | Replaces `patientName` string |
| `appointment_id` | `UUID` | `NULL REFERENCES appointments(id) ON DELETE SET NULL` | Optional visit link |
| `invoice_number` | `VARCHAR(64)` | `NOT NULL` | e.g. `HV-INV-2026-081` |
| `service_summary` | `TEXT` | `NOT NULL` | Summary of billed procedures |
| `amount_cents` | `INTEGER` | `NOT NULL CHECK (amount_cents >= 0)` | Total billed in cents |
| `paid_cents` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (paid_cents >= 0)` | Total paid in cents |
| `due_date` | `DATE` | `NOT NULL` | |
| `status` | `invoice_status` | `NOT NULL DEFAULT 'PENDING'` | `PAID`, `PENDING`, `OVERDUE` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

- **Unique Constraint:** `(clinic_id, invoice_number)`
- **Index:** `(clinic_id, patient_id, status)`

#### `invoice_payments` *(Recommended)*
Ledger of individual full or partial payments (`recordInvoicePayment` in `clinicApiService.ts`).

| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | |
| `clinic_id` | `UUID` | `NOT NULL REFERENCES clinics(id) ON DELETE CASCADE` | Tenant scope |
| `invoice_id` | `UUID` | `NOT NULL REFERENCES invoices(id) ON DELETE CASCADE` | |
| `amount_cents` | `INTEGER` | `NOT NULL CHECK (amount_cents > 0)` | |
| `payment_method` | `VARCHAR(40)` | `NOT NULL DEFAULT 'CARD'` | `CARD`, `CASH`, `INSURANCE`, `BANK_TRANSFER` |
| `recorded_by_user_id` | `UUID` | `NOT NULL REFERENCES users(id)` | Accountant/admin/receptionist |
| `paid_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `notes` | `TEXT` | `NULL` | |

---

### 3.5 Optional / Recommended Supporting Tables

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| **`clinic_services`** | Replaces static `DENTAL_SERVICES` in `clinicData.ts` so each clinic can customize services and prices | `id`, `clinic_id`, `slug`, `title`, `description`, `default_price_cents`, `is_active` |
| **`clinic_rooms`** | Normalizes treatment suites/rooms (`Suite 1`, `Room A`) per clinic | `id`, `clinic_id`, `name`, `is_active` |
| **`audit_logs`** | Compliance & security trail for clinical notes, prescriptions, billing, and tenant governance | `id`, `clinic_id` (nullable), `actor_user_id`, `action`, `resource_type`, `resource_id`, `metadata` (JSONB), `created_at` |

---

## 4. Security & Tenant Isolation Rules

Backend middleware/authorization must mirror the rules currently simulated in `clinicApiService.ts` and `roles.ts`:

1. **Tenant Scoping:** Every query and mutation on `patients`, `appointments`, `appointment_requests`, `dental_records`, `prescriptions`, `invoices`, `invoice_payments`, `clinic_memberships`, and `staff_invitations` must filter by `clinic_id` verified against the caller's active `clinic_memberships` row (`is_active = TRUE`).
2. **Super Admin Restriction:** `SUPER_ADMIN` accounts can manage `clinics` and `subscription_plans`, and view aggregated counts (`staffCount`, `patientCount`, `monthlyRevenueUsd`), but **cannot** directly read or mutate tenant `patients`, `dental_records`, or `prescriptions`.
3. **Patient Portal Scope:** Users with role `PATIENT` can only access `appointments`, `dental_records`, `prescriptions`, and `invoices` where `patients.user_id = current_user.id` within their active `clinic_id`.
4. **Public Clinic Registration:** Creating a clinic (`POST /api/auth/register-clinic`) must always provision the owner with `CLINIC_ADMIN` membership and never allow `SUPER_ADMIN` assignment.

---

## 5. Planned Backend API Endpoints Mapping

| Endpoint | Method | Primary Tables Used |
| :--- | :--- | :--- |
| `/api/auth/login` | `POST` | `users`, `clinic_memberships`, `user_sessions` |
| `/api/auth/session` | `GET` | `user_sessions`, `users`, `clinic_memberships` |
| `/api/auth/logout` | `POST` | `user_sessions` |
| `/api/auth/select-clinic` | `POST` | `user_sessions`, `clinic_memberships` |
| `/api/auth/register-clinic` | `POST` | `clinics`, `clinic_subscriptions`, `users`, `clinic_memberships`, `user_sessions` |
| `/api/auth/forgot-password` | `POST` | `users`, `password_reset_tokens` |
| `/api/auth/reset-password` | `POST` | `password_reset_tokens`, `users` |
| `/api/auth/accept-invite` | `POST` | `staff_invitations`, `users`, `clinic_memberships`, `user_sessions` |
| `/api/plans` | `GET` | `subscription_plans` |
| `/api/platform/clinics` | `GET`, `PATCH` | `clinics`, `subscription_plans`, `clinic_memberships`, `patients` |
| `/api/clinics/:clinicId/patients` | `GET`, `POST` | `patients` |
| `/api/clinics/:clinicId/appointments` | `GET`, `POST`, `PATCH` | `appointments`, `patients` |
| `/api/clinics/:clinicId/appointment-requests` | `POST`, `GET`, `PATCH` | `appointment_requests`, `appointments`, `patients` |
| `/api/clinics/:clinicId/clinical-records` | `GET`, `POST`, `PATCH` | `dental_records`, `patients` |
| `/api/clinics/:clinicId/prescriptions` | `GET`, `POST` | `prescriptions`, `patients` |
| `/api/clinics/:clinicId/invoices` | `GET`, `POST` | `invoices`, `patients` |
| `/api/clinics/:clinicId/invoices/:id/payments` | `POST` | `invoices`, `invoice_payments` |
| `/api/clinics/:clinicId/staff` | `GET`, `PATCH` | `clinic_memberships`, `users` |
| `/api/clinics/:clinicId/invitations` | `GET`, `POST` | `staff_invitations` |
| `/api/clinics/:clinicId/portal` | `GET` | `clinics`, `patients`, `appointments`, `dental_records`, `prescriptions`, `invoices` |
