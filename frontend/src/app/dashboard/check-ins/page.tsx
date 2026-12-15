"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { UserCheck, UserPlus } from "lucide-react"
import { useTranslations } from "next-intl"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"

export default function FrontDeskCheckInsPage() {
  const t = useTranslations("DashboardPages.checkIns")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")

  const [selectedPatientId, setSelectedPatientId] = useState("")
  const [selectedApptId, setSelectedApptId] = useState("")

  const { data: queueEntries = [] } = useQuery({
    queryKey: ["clinic", clinicId, "queue"],
    queryFn: () => clinicApiService.getQueueEntries(),
    enabled: Boolean(session && clinicId),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const { data: appointments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "appointments"],
    queryFn: () => clinicApiService.getAppointments(),
    enabled: Boolean(session && clinicId),
  })

  const patientMap = new Map(
    patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])
  )

  async function handleQueueAction(
    entryId: number,
    action: "check-in" | "call" | "complete" | "leave"
  ) {
    await clinicApiService.transitionQueueEntry(entryId, action)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "queue"],
    })
  }

  async function handleAddQueueEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedPatientId) return
    await clinicApiService.createQueueEntry({
      patient: Number(selectedPatientId),
      appointment: selectedApptId ? Number(selectedApptId) : null,
    })
    setSelectedPatientId("")
    setSelectedApptId("")
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "queue"],
    })
  }

  return (
    <ProtectedRouteGuard requiredPermission="checkins:manage" requireClinicSelection>
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
      >
        <div className="space-y-6">
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
            <CardHeader className="px-6 pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-[#16324F]">
                <UserPlus className="size-4 text-[#087E8B]" />
                <span>{t("addCardTitle")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              <form
                onSubmit={handleAddQueueEntry}
                className="flex flex-col gap-3 sm:flex-row sm:items-end"
              >
                <div className="flex-1 space-y-1">
                  <label htmlFor="q-pat" className="text-xs font-medium text-[#64748B]">
                    {t("patientRequired")}
                  </label>
                  <select
                    id="q-pat"
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    required
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                  >
                    <option value="">{tCommon("selectPatient")}</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.first_name} {p.last_name} ({p.patient_code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 space-y-1">
                  <label htmlFor="q-appt" className="text-xs font-medium text-[#64748B]">
                    {t("linkedApptLabel")}
                  </label>
                  <select
                    id="q-appt"
                    value={selectedApptId}
                    onChange={(e) => setSelectedApptId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                  >
                    <option value="">{t("walkInOption")}</option>
                    {appointments.map((a) => (
                      <option key={a.id} value={a.id}>
                        #{a.id} · {patientMap.get(a.patient) ?? `${tCommon("patient")} #${a.patient}`} (
                        {a.status})
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  type="submit"
                  className="h-9 bg-[#087E8B] px-4 text-xs text-white hover:bg-[#087E8B]/90"
                >
                  {t("addQueueBtn")}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <UserCheck className="size-4 text-[#087E8B]" />
                <span>{t("todaysQueue", { count: queueEntries.length })}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto px-6">
              {queueEntries.length === 0 ? (
                <p className="text-sm text-[#64748B]">{t("emptyQueue")}</p>
              ) : (
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                      <th className="py-2.5 pr-4">{t("queueNum")}</th>
                      <th className="py-2.5 pr-4">{tCommon("patient")}</th>
                      <th className="py-2.5 pr-4">{tCommon("date")}</th>
                      <th className="py-2.5 pr-4">{tCommon("status")}</th>
                      <th className="py-2.5 text-right">{tCommon("actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {queueEntries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#087E8B]">
                          #{entry.queue_number}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-[#16324F]">
                          {patientMap.get(entry.patient) ??
                            `${tCommon("patient")} #${entry.patient}`}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#64748B]">
                          {entry.queue_date}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="outline">{entry.status}</Badge>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => void handleQueueAction(entry.id, "check-in")}
                              className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#087E8B]"
                            >
                              {t("checkIn")}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => void handleQueueAction(entry.id, "call")}
                              className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#087E8B]"
                            >
                              {t("call")}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => void handleQueueAction(entry.id, "complete")}
                              className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                            >
                              {t("done")}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => void handleQueueAction(entry.id, "leave")}
                              className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#64748B]"
                            >
                              {t("left")}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
