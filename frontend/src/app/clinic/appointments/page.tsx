"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarPlus } from "lucide-react"
import { useTranslations } from "next-intl"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { EntityAvatar } from "@/components/shared/PhotoAvatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { hasPermission } from "@/config/roles"
import { useClinicPhotos } from "@/lib/photoStorage"
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type DjangoAppointmentStatus,
} from "@/services/clinicApiService"

export default function ClinicAppointmentsPage() {
  const t = useTranslations("DashboardPages.appointments")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")
  const canWrite = hasPermission(session?.activeRole, "appointments:write", activeClinic)
  const { getPatientPhoto } = useClinicPhotos(clinicId)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [patientId, setPatientId] = useState("")
  const [dentistId, setDentistId] = useState(session?.userId ?? "")
  const [serviceId, setServiceId] = useState("")
  const [startsAt, setStartsAt] = useState("2026-12-09T10:30")
  const [endsAt, setEndsAt] = useState("2026-12-09T11:15")
  const [reason, setReason] = useState("")
  const [errorMessage, setErrorMessage] = useState("")

  const { data: appointments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "appointments"],
    queryFn: () => clinicApiService.getAppointments(),
    enabled: Boolean(session && clinicId),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const { data: services = [] } = useQuery({
    queryKey: ["clinic", clinicId, "services"],
    queryFn: () => clinicApiService.getServices(),
    enabled: Boolean(session && clinicId),
  })

  const patientMap = new Map(
    patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])
  )
  const serviceMap = new Map(services.map((s) => [s.id, s.name]))

  async function handleTransition(id: number, status: DjangoAppointmentStatus) {
    setErrorMessage("")
    try {
      await clinicApiService.transitionAppointment(id, status)
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "appointments"],
      })
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t("errStatus")
      )
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!patientId || !dentistId) return
    setErrorMessage("")
    try {
      await clinicApiService.createAppointment({
        patient: Number(patientId),
        dentist: Number(dentistId),
        service: serviceId ? Number(serviceId) : null,
        starts_at: new Date(startsAt).toISOString(),
        ends_at: new Date(endsAt).toISOString(),
        reason: reason.trim(),
      })
      setReason("")
      setDialogOpen(false)
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "appointments"],
      })
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t("errBook")
      )
    }
  }

  return (
    <ProtectedRouteGuard
      requiredPermission="appointments:read"
      requireClinicSelection
    >
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
        actions={
          canWrite ? (
            <Button
              type="button"
              onClick={() => {
                setErrorMessage("")
                if (!patientId && patients[0]) setPatientId(String(patients[0].id))
                if (!dentistId && session?.userId) setDentistId(session.userId)
                setDialogOpen(true)
              }}
              className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
            >
              <CalendarPlus className="size-4" />
              <span>{t("bookBtn")}</span>
            </Button>
          ) : null
        }
      >
        <div className="space-y-4">
          {errorMessage ? (
            <div className="rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] px-4 py-2.5 text-xs font-medium text-[#16324F]">
              {errorMessage}
            </div>
          ) : null}

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                {t("scheduleTitle", { count: appointments.length })}
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto px-6">
              {appointments.length === 0 ? (
                <p className="text-sm text-[#64748B]">{t("empty")}</p>
              ) : (
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                      <th className="py-3 pr-4">{t("startEnd")}</th>
                      <th className="py-3 pr-4">{tCommon("patient")}</th>
                      <th className="py-3 pr-4">{t("serviceReason")}</th>
                      <th className="py-3 pr-4">{t("dentistId")}</th>
                      <th className="py-3 pr-4">{tCommon("status")}</th>
                      {canWrite ? (
                        <th className="py-3 text-right">{t("transition")}</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {appointments.map((appt) => (
                      <tr key={appt.id}>
                        <td className="py-3.5 pr-4">
                          <p className="font-medium text-[#16324F]">
                            {new Date(appt.starts_at).toLocaleString()}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {t("endsAt")} {new Date(appt.ends_at).toLocaleTimeString()}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <EntityAvatar
                              src={getPatientPhoto(appt.patient)}
                              name={
                                patientMap.get(appt.patient) ??
                                `${tCommon("patient")} #${appt.patient}`
                              }
                              size="sm"
                            />
                            <span className="font-semibold text-[#16324F]">
                              {patientMap.get(appt.patient) ??
                                `${tCommon("patient")} #${appt.patient}`}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                          {(appt.service && serviceMap.get(appt.service)) ||
                            appt.reason ||
                            "—"}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-[#64748B]">
                          #{appt.dentist}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge
                            variant={
                              appt.status === "completed" ? "default" : "outline"
                            }
                          >
                            {appt.status}
                          </Badge>
                        </td>
                        {canWrite ? (
                          <td className="py-3.5 text-right">
                            <div className="inline-flex gap-1.5">
                              {appt.status === "booked" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() =>
                                    void handleTransition(appt.id, "confirmed")
                                  }
                                  className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#087E8B]"
                                >
                                  {t("confirm")}
                                </Button>
                              ) : null}
                              {(appt.status === "booked" ||
                                appt.status === "confirmed") ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() =>
                                    void handleTransition(appt.id, "checked_in")
                                  }
                                  className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#087E8B]"
                                >
                                  {t("checkIn")}
                                </Button>
                              ) : null}
                              {appt.status === "checked_in" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() =>
                                    void handleTransition(appt.id, "in_progress")
                                  }
                                  className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#087E8B]"
                                >
                                  {t("startChair")}
                                </Button>
                              ) : null}
                              {appt.status === "in_progress" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() =>
                                    void handleTransition(appt.id, "completed")
                                  }
                                  className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#087E8B]"
                                >
                                  {t("complete")}
                                </Button>
                              ) : null}
                              {(appt.status === "booked" ||
                                appt.status === "confirmed" ||
                                appt.status === "checked_in") ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() =>
                                    void handleTransition(appt.id, "cancelled")
                                  }
                                  className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#64748B]"
                                >
                                  {t("cancelAppt")}
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("bookTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("bookDesc")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="appt-patient">{t("patientRequired")}</Label>
                <select
                  id="appt-patient"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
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

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="appt-dentist-id">{t("dentistIdRequired")}</Label>
                  <Input
                    id="appt-dentist-id"
                    type="number"
                    value={dentistId}
                    onChange={(e) => setDentistId(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="appt-service">{tCommon("service")}</Label>
                  <select
                    id="appt-service"
                    value={serviceId}
                    onChange={(e) => setServiceId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                  >
                    <option value="">{t("optionalService")}</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="appt-start">{t("startsAtRequired")}</Label>
                  <Input
                    id="appt-start"
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="appt-end">{t("endsAtRequired")}</Label>
                  <Input
                    id="appt-end"
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="appt-reason">{t("reasonLabel")}</Label>
                <Input
                  id="appt-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t("reasonPlaceholder")}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  {t("createBtn")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
