"use client"

import Link from "next/link"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  FileText,
  UserCog,
  Users,
} from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { hasPermission, ROLE_METADATA } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"
import type { AppointmentStatus, DentalRecordEntry } from "@/types/saas"

export default function ClinicDashboardPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const role = session?.activeRole

  const canPatients = hasPermission(role, "patients:read")
  const canAppointments = hasPermission(role, "appointments:read")
  const canAppointmentsWrite = hasPermission(role, "appointments:write")
  const canClinical = hasPermission(role, "clinical:read")
  const canClinicalWrite = hasPermission(role, "clinical:write")
  const canPrescriptions = hasPermission(role, "prescriptions:read")
  const canBilling = hasPermission(role, "billing:read")
  const canBillingWrite = hasPermission(role, "billing:write")
  const canManageStaff = hasPermission(role, "clinic:manage_staff")

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(session, clinicId),
    enabled: Boolean(session && clinicId && canPatients),
  })

  const { data: appointments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "appointments"],
    queryFn: () => clinicApiService.getAppointments(session, clinicId),
    enabled: Boolean(session && clinicId && canAppointments),
  })

  const { data: clinicalRecords = [] } = useQuery({
    queryKey: ["clinic", clinicId, "clinical"],
    queryFn: () => clinicApiService.getClinicalRecords(session, clinicId),
    enabled: Boolean(session && clinicId && canClinical),
  })

  const { data: prescriptions = [] } = useQuery({
    queryKey: ["clinic", clinicId, "prescriptions"],
    queryFn: () => clinicApiService.getPrescriptions(session, clinicId),
    enabled: Boolean(session && clinicId && canPrescriptions),
  })

  const { data: invoices = [] } = useQuery({
    queryKey: ["clinic", clinicId, "invoices"],
    queryFn: () => clinicApiService.getInvoices(session, clinicId),
    enabled: Boolean(session && clinicId && canBilling),
  })

  const { data: staffMembers = [] } = useQuery({
    queryKey: ["clinic", clinicId, "staff"],
    queryFn: () => clinicApiService.getStaffMembers(session, clinicId),
    enabled: Boolean(session && clinicId && canManageStaff),
  })

  async function handleStatusUpdate(id: string, status: AppointmentStatus) {
    if (!clinicId) return
    await clinicApiService.updateAppointmentStatus(session, clinicId, id, status)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "appointments"],
    })
  }

  async function handlePrepToggle(record: DentalRecordEntry) {
    if (!clinicId) return
    const nextPrep =
      record.prepStatus === "PENDING_PREP"
        ? "CHART_UPDATED"
        : record.prepStatus === "CHART_UPDATED"
          ? "COMPLETED"
          : "PENDING_PREP"
    await clinicApiService.updateRecordPrepStatus(session, clinicId, record.id, nextPrep)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "clinical"],
    })
  }

  async function handleRecordPayment(invoiceId: string) {
    if (!clinicId) return
    await clinicApiService.recordInvoicePayment(session, clinicId, invoiceId)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "invoices"],
    })
  }

  const totalCollected = invoices.reduce((sum, inv) => sum + inv.paidUsd, 0)
  const totalOutstanding = invoices.reduce(
    (sum, inv) => sum + Math.max(0, inv.amountUsd - inv.paidUsd),
    0
  )

  const roleLabel = role ? ROLE_METADATA[role].label : "Clinic Workspace"

  return (
    <ProtectedRouteGuard
      allowedRoles={[
        "CLINIC_ADMIN",
        "DENTIST",
        "RECEPTIONIST",
        "DENTAL_ASSISTANT",
        "ACCOUNTANT",
      ]}
      requireClinicSelection
    >
      <DashboardShell
        title={`${roleLabel} Dashboard`}
        subtitle={
          activeClinic
            ? `${activeClinic.name} (${activeClinic.city}) · Tenant ID: ${activeClinic.id}`
            : "Clinic Workspace"
        }
        actions={
          canManageStaff ? (
            <Link href="/dashboard/staff">
              <Button className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90">
                <UserCog className="size-4" />
                <span>Manage Staff</span>
              </Button>
            </Link>
          ) : null
        }
      >
        <div className="space-y-6">
          {/* Role-Aware Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {canPatients ? (
              <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      Clinic Patients
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      {patients.length}
                    </p>
                    <p className="mt-0.5 text-xs text-[#087E8B]">
                      Isolated to {activeClinic?.name}
                    </p>
                  </div>
                  <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                    <Users className="size-5" />
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {canAppointments ? (
              <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      Appointments
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      {appointments.length}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {
                        appointments.filter(
                          (a) => a.status === "CHECKED_IN" || a.status === "IN_CHAIR"
                        ).length
                      }{" "}
                      active in clinic
                    </p>
                  </div>
                  <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                    <Calendar className="size-5" />
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {canClinical ? (
              <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      Dental Chart Entries
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      {clinicalRecords.length}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {canPrescriptions
                        ? `${prescriptions.length} prescriptions issued`
                        : "Chairside records"}
                    </p>
                  </div>
                  <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                    <FileText className="size-5" />
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {canBilling ? (
              <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      Collected Revenue
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      ${totalCollected.toLocaleString()}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      ${totalOutstanding.toLocaleString()} outstanding
                    </p>
                  </div>
                  <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                    <DollarSign className="size-5" />
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {canManageStaff ? (
              <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      Clinic Staff Team
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      {staffMembers.filter((s) => s.isActive).length}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      of {staffMembers.length} total accounts
                    </p>
                  </div>
                  <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                    <UserCog className="size-5" />
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>

          {/* Role-Specific Primary Operational Table */}
          {role === "ACCOUNTANT" && canBilling ? (
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="flex flex-row items-center justify-between px-6 pb-3">
                <CardTitle className="text-base font-semibold text-[#16324F]">
                  Clinic Invoices &amp; Pending Balances
                </CardTitle>
                <Link
                  href="/dashboard/billing"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#087E8B] hover:underline"
                >
                  <span>Full Billing Ledger</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="overflow-x-auto px-6">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                      <th className="py-2.5 pr-4">Invoice</th>
                      <th className="py-2.5 pr-4">Patient</th>
                      <th className="py-2.5 pr-4">Amount</th>
                      <th className="py-2.5 pr-4">Balance</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {invoices.map((inv) => {
                      const balance = inv.amountUsd - inv.paidUsd
                      return (
                        <tr key={inv.id}>
                          <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#16324F]">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-[#16324F]">
                              {inv.patientName}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {inv.serviceSummary}
                            </p>
                          </td>
                          <td className="py-3 pr-4">${inv.amountUsd}</td>
                          <td className="py-3 pr-4 font-medium">${balance}</td>
                          <td className="py-3 pr-4">
                            <Badge variant={inv.status === "PAID" ? "default" : "outline"}>
                              {inv.status}
                            </Badge>
                          </td>
                          <td className="py-3 text-right">
                            {canBillingWrite && inv.status !== "PAID" ? (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => void handleRecordPayment(inv.id)}
                                className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                              >
                                Mark Paid
                              </Button>
                            ) : (
                              <span className="text-xs text-[#64748B]">Settled</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          ) : null}

          {role === "DENTAL_ASSISTANT" && canClinical ? (
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="flex flex-row items-center justify-between px-6 pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <ClipboardList className="size-4 text-[#087E8B]" />
                  <span>Chairside Preparation &amp; Dental Chart Queue</span>
                </CardTitle>
                <Link
                  href="/dashboard/clinical"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#087E8B] hover:underline"
                >
                  <span>Open Clinical Records</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-3 px-6">
                {clinicalRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#16324F]">
                          {rec.patientName}
                        </span>
                        <Badge variant="outline">{rec.toothNotation}</Badge>
                      </div>
                      <p className="text-xs text-[#64748B]">{rec.clinicalNote}</p>
                    </div>
                    {canClinicalWrite ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void handlePrepToggle(rec)}
                        className="h-8 shrink-0 border-[#E2E8F0] bg-white text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>{rec.prepStatus}</span>
                      </Button>
                    ) : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {canAppointments ? (
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="flex flex-row items-center justify-between px-6 pb-3">
                <CardTitle className="text-base font-semibold text-[#16324F]">
                  Active Clinic Schedule ({activeClinic?.name})
                </CardTitle>
                <Link
                  href="/dashboard/appointments"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#087E8B] hover:underline"
                >
                  <span>View All Appointments</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="overflow-x-auto px-6">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                      <th className="py-2.5 pr-4">Time &amp; Room</th>
                      <th className="py-2.5 pr-4">Patient</th>
                      <th className="py-2.5 pr-4">Treatment</th>
                      <th className="py-2.5 pr-4">Dentist</th>
                      <th className="py-2.5 pr-4">Status</th>
                      {canAppointmentsWrite ? (
                        <th className="py-2.5 text-right">Workflow</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {appointments.map((appt) => (
                      <tr key={appt.id}>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-[#16324F]">{appt.time}</p>
                          <p className="text-xs text-[#64748B]">
                            {appt.date} · {appt.room}
                          </p>
                        </td>
                        <td className="py-3 pr-4 font-medium text-[#16324F]">
                          {appt.patientName}
                        </td>
                        <td className="py-3 pr-4 text-[#64748B]">
                          {appt.treatmentType}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#64748B]">
                          {appt.dentistName}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              appt.status === "COMPLETED" ? "default" : "outline"
                            }
                          >
                            {appt.status}
                          </Badge>
                        </td>
                        {canAppointmentsWrite ? (
                          <td className="py-3 text-right">
                            {appt.status === "SCHEDULED" ? (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  void handleStatusUpdate(appt.id, "CHECKED_IN")
                                }
                                className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                              >
                                Check In
                              </Button>
                            ) : appt.status === "CHECKED_IN" ? (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  void handleStatusUpdate(appt.id, "IN_CHAIR")
                                }
                                className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                              >
                                Move to Chair
                              </Button>
                            ) : appt.status === "IN_CHAIR" ? (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  void handleStatusUpdate(appt.id, "COMPLETED")
                                }
                                className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                              >
                                Complete
                              </Button>
                            ) : (
                              <span className="text-xs text-[#64748B]">—</span>
                            )}
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
