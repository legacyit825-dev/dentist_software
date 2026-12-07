"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Calendar,
  CreditCard,
  FileText,
  Pill,
  ShieldCheck,
  User,
} from "lucide-react"

import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type PatientPortalSnapshot,
} from "@/services/clinicApiService"

export default function PatientPortalPage() {
  const { session, activeClinic } = useAuth()
  const [snapshot, setSnapshot] = useState<PatientPortalSnapshot | null>(null)
  const [notice, setNotice] = useState<string>("")

  useEffect(() => {
    let active = true
    if (!session || !activeClinic?.id) return

    clinicApiService
      .getPatientPortalData(session, activeClinic.id)
      .then((data) => {
        if (active) {
          setSnapshot(data)
        }
      })
      .catch(() => {
        if (active) {
          setSnapshot(null)
        }
      })

    return () => {
      active = false
    }
  }, [session, activeClinic?.id])

  const outstandingBalance = useMemo(() => {
    if (!snapshot) return 0
    return snapshot.invoices.reduce(
      (sum, inv) => sum + Math.max(0, inv.amountUsd - inv.paidUsd),
      0
    )
  }, [snapshot])

  const upcomingCount = useMemo(() => {
    if (!snapshot) return 0
    return snapshot.appointments.filter(
      (a) => a.status !== "CANCELLED" && a.status !== "COMPLETED"
    ).length
  }, [snapshot])

  return (
    <DashboardShell
      title="Patient Portal"
      subtitle={
        activeClinic
          ? `${activeClinic.name} (${activeClinic.city}) · Patient View Only`
          : "Patient Dental Records & Appointments"
      }
    >
      <div className="space-y-6">
        <Card className="rounded-xl border border-[#087E8B]/20 bg-[#DFF5F5]/45 py-4 ring-0">
          <CardContent className="flex flex-col justify-between gap-4 px-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#087E8B] text-white">
                <User className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#16324F]">
                  Welcome, {snapshot?.patient?.fullName ?? session?.fullName}
                </p>
                <p className="text-xs text-[#64748B]">
                  Patient Code:{" "}
                  <span className="font-mono font-medium text-[#16324F]">
                    {snapshot?.patient?.patientCode ?? session?.linkedPatientId ?? "—"}
                  </span>{" "}
                  · Primary Dentist:{" "}
                  <span className="font-medium text-[#16324F]">
                    {snapshot?.patient?.assignedDentist ?? "Assigned at clinic"}
                  </span>
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#087E8B]/25 bg-white px-3 py-1.5 text-xs font-medium text-[#16324F]">
              <ShieldCheck className="size-3.5 text-[#087E8B]" />
              <span>Private Patient Scope (Clinic Staff Routes Blocked)</span>
            </div>
          </CardContent>
        </Card>

        {notice ? (
          <div className="rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] px-4 py-2.5 text-xs font-medium text-[#16324F]">
            {notice}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
            <CardContent className="flex items-center justify-between px-6">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  Upcoming Appointments
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                  {upcomingCount}
                </p>
              </div>
              <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                <Calendar className="size-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
            <CardContent className="flex items-center justify-between px-6">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  Treatment &amp; Rx Entries
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                  {(snapshot?.clinicalRecords.length ?? 0) +
                    (snapshot?.prescriptions.length ?? 0)}
                </p>
              </div>
              <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                <FileText className="size-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
            <CardContent className="flex items-center justify-between px-6">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  Outstanding Balance
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                  ${outstandingBalance}
                </p>
              </div>
              <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                <CreditCard className="size-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="px-6 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
              <Calendar className="size-4 text-[#087E8B]" />
              <span>My Dental Appointments</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto px-6">
            {snapshot && snapshot.appointments.length > 0 ? (
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-2.5 pr-4">Date &amp; Time</th>
                    <th className="py-2.5 pr-4">Treatment</th>
                    <th className="py-2.5 pr-4">Dentist</th>
                    <th className="py-2.5 pr-4">Room</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {snapshot.appointments.map((apt) => (
                    <tr key={apt.id}>
                      <td className="py-3 pr-4 text-[#16324F]">
                        <p className="font-medium">{apt.date}</p>
                        <p className="text-xs text-[#64748B]">{apt.time}</p>
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#16324F]">
                        {apt.treatmentType}
                      </td>
                      <td className="py-3 pr-4 text-[#64748B]">{apt.dentistName}</td>
                      <td className="py-3 pr-4 text-[#64748B]">{apt.room}</td>
                      <td className="py-3 text-right">
                        <Badge variant="outline">{apt.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-[#64748B]">
                No appointments found for your account in {activeClinic?.name ?? "this clinic"}.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <FileText className="size-4 text-[#087E8B]" />
                <span>Treatment Summaries</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              {snapshot && snapshot.clinicalRecords.length > 0 ? (
                snapshot.clinicalRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#16324F]">
                        {rec.treatmentPerformed}
                      </span>
                      <Badge variant="outline">{rec.toothNotation}</Badge>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#087E8B]">
                      {rec.diagnosis}
                    </p>
                    <p className="mt-1.5 text-xs text-[#64748B]">
                      {rec.clinicalNote}
                    </p>
                    <p className="mt-2 text-[11px] text-[#64748B]">
                      {rec.dentistName} · {rec.recordedAt}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[#64748B]">
                  No clinical summaries available yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <Pill className="size-4 text-[#087E8B]" />
                <span>Active Prescriptions</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              {snapshot && snapshot.prescriptions.length > 0 ? (
                snapshot.prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#16324F]">
                        {rx.medication}
                      </span>
                      <span className="text-xs font-medium text-[#087E8B]">
                        {rx.duration}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">{rx.dosage}</p>
                    <p className="mt-2 text-[11px] text-[#64748B]">
                      Prescribed by {rx.prescribedBy} · {rx.issuedDate}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[#64748B]">
                  No prescriptions issued for this patient account.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="px-6 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
              <CreditCard className="size-4 text-[#087E8B]" />
              <span>Billing &amp; Statements</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto px-6">
            {snapshot && snapshot.invoices.length > 0 ? (
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-2.5 pr-4">Invoice</th>
                    <th className="py-2.5 pr-4">Service</th>
                    <th className="py-2.5 pr-4">Total</th>
                    <th className="py-2.5 pr-4">Balance</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {snapshot.invoices.map((inv) => {
                    const balance = Math.max(0, inv.amountUsd - inv.paidUsd)
                    return (
                      <tr key={inv.id}>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#16324F]">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-[#16324F]">
                            {inv.serviceSummary}
                          </p>
                          <p className="text-xs text-[#64748B]">Due {inv.dueDate}</p>
                        </td>
                        <td className="py-3 pr-4 text-[#16324F]">${inv.amountUsd}</td>
                        <td className="py-3 pr-4 font-medium text-[#16324F]">
                          ${balance}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={inv.status === "PAID" ? "default" : "outline"}>
                            {inv.status}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              setNotice(
                                `Simulated receipt view opened for ${inv.invoiceNumber}. Online payment gateway will connect when backend billing is enabled.`
                              )
                            }
                            className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                          >
                            {balance > 0 ? "View Statement" : "Receipt"}
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-[#64748B]">
                No billing statements found for your patient profile.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  )
}
