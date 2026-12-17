"use client"

import { Suspense, useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ClipboardList, Grid2x2, Plus } from "lucide-react"
import { useTranslations } from "next-intl"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { DentalTreatmentChartWorkspace } from "@/components/dental-chart/DentalTreatmentChartWorkspace"
import { decodeTreatmentSurfaces } from "@/components/dental-chart/odontogramData"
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
import { Textarea } from "@/components/ui/textarea"
import { hasPermission } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type DjangoTreatmentStatus,
} from "@/services/clinicApiService"

export default function TreatmentPlansPage() {
  const t = useTranslations("DashboardPages.treatmentPlans")
  const tOdont = useTranslations("DashboardPages.odontogram")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")
  const canWrite = hasPermission(
    session?.activeRole,
    "treatment_plans:write",
    activeClinic
  )

  const [activeTab, setActiveTab] = useState<"chart" | "all">("chart")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [patientId, setPatientId] = useState("")
  const [serviceId, setServiceId] = useState("")
  const [dentistId, setDentistId] = useState(session?.userId ?? "")
  const [toothNumber, setToothNumber] = useState("")
  const [notes, setNotes] = useState("")
  const [followupAdvice, setFollowupAdvice] = useState("")

  const { data: treatments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "treatments"],
    queryFn: () => clinicApiService.getTreatments(),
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

  async function handleCreateTreatment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!patientId || !serviceId || !dentistId) return

    await clinicApiService.createTreatment({
      patient: Number(patientId),
      service: Number(serviceId),
      dentist: Number(dentistId),
      tooth_number: toothNumber.trim(),
      planned_on: new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
      followup_advice: followupAdvice.trim(),
    })

    setToothNumber("")
    setNotes("")
    setFollowupAdvice("")
    setDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "treatments"],
    })
  }

  async function handleStatusChange(id: number, status: DjangoTreatmentStatus) {
    await clinicApiService.updateTreatment(id, { status })
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "treatments"],
    })
  }

  return (
    <ProtectedRouteGuard
      requiredPermission="treatment_plans:read"
      requireClinicSelection
    >
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab("chart")}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
                  activeTab === "chart"
                    ? "bg-[#087E8B] text-white"
                    : "text-[#64748B] hover:text-[#16324F]"
                }`}
              >
                <Grid2x2 className="size-3.5" />
                <span>{tOdont("tabChart")}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
                  activeTab === "all"
                    ? "bg-[#087E8B] text-white"
                    : "text-[#64748B] hover:text-[#16324F]"
                }`}
              >
                <ClipboardList className="size-3.5" />
                <span>
                  {tOdont("tabAllTreatments", { count: treatments.length })}
                </span>
              </button>
            </div>

            {canWrite && activeTab === "all" ? (
              <Button
                type="button"
                onClick={() => {
                  if (!patientId && patients[0]) setPatientId(String(patients[0].id))
                  if (!serviceId && services[0]) setServiceId(String(services[0].id))
                  if (!dentistId && session?.userId) setDentistId(session.userId)
                  setDialogOpen(true)
                }}
                className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
              >
                <Plus className="size-4" />
                <span>{t("planBtn")}</span>
              </Button>
            ) : null}
          </div>
        }
      >
        {activeTab === "chart" ? (
          <Suspense
            fallback={
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
                {tOdont("loadingChart")}
              </div>
            }
          >
            <DentalTreatmentChartWorkspace />
          </Suspense>
        ) : (
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <ClipboardList className="size-4 text-[#087E8B]" />
                <span>{t("listTitle", { count: treatments.length })}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              {treatments.length === 0 ? (
                <p className="text-sm text-[#64748B]">{t("empty")}</p>
              ) : (
                treatments.map((tx) => {
                  const { cleanNotes } = decodeTreatmentSurfaces(tx.notes)
                  return (
                    <div
                      key={tx.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#16324F]">
                            {serviceMap.get(tx.service) ??
                              `${tCommon("service")} #${tx.service}`}
                          </span>
                          <Badge
                            variant={
                              tx.status === "completed" ? "default" : "outline"
                            }
                          >
                            {tOdont(`treatmentStatuses.${tx.status}`)}
                          </Badge>
                          {tx.tooth_number ? (
                            <Badge variant="outline">
                              {t("toothBadge", { num: tx.tooth_number })}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-xs font-medium text-[#087E8B]">
                          {patientMap.get(tx.patient) ??
                            `${tCommon("patient")} #${tx.patient}`}{" "}
                          · ${tx.cost}
                        </p>
                        {cleanNotes ? (
                          <p className="text-xs text-[#64748B]">{cleanNotes}</p>
                        ) : null}
                      </div>

                      {canWrite ? (
                        <div className="shrink-0">
                          <select
                            value={tx.status}
                            aria-label={`${tCommon("status")} ${tx.id}`}
                            onChange={(e) =>
                              void handleStatusChange(
                                tx.id,
                                e.target.value as DjangoTreatmentStatus
                              )
                            }
                            className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#16324F]"
                          >
                            <option value="planned">
                              {tOdont("treatmentStatuses.planned")}
                            </option>
                            <option value="in_progress">
                              {tOdont("treatmentStatuses.in_progress")}
                            </option>
                            <option value="completed">
                              {tOdont("treatmentStatuses.completed")}
                            </option>
                            <option value="cancelled">
                              {tOdont("treatmentStatuses.cancelled")}
                            </option>
                          </select>
                        </div>
                      ) : null}
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("dialogTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("dialogDesc")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateTreatment} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tp-pat">{t("patientRequired")}</Label>
                <select
                  id="tp-pat"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                >
                  <option value="">{tCommon("selectPatient")}</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.first_name} {p.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp-svc">{t("serviceRequired")}</Label>
                <select
                  id="tp-svc"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  required
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                >
                  <option value="">{t("selectService")}</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (${s.price})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tp-den">{t("dentistIdRequired")}</Label>
                  <Input
                    id="tp-den"
                    type="number"
                    value={dentistId}
                    onChange={(e) => setDentistId(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tp-tooth">{t("toothLabel")}</Label>
                  <Input
                    id="tp-tooth"
                    value={toothNumber}
                    onChange={(e) => setToothNumber(e.target.value)}
                    placeholder="19"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp-notes">{t("treatmentNotesLabel")}</Label>
                <Textarea
                  id="tp-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp-advice">{t("followupAdviceLabel")}</Label>
                <Input
                  id="tp-advice"
                  value={followupAdvice}
                  onChange={(e) => setFollowupAdvice(e.target.value)}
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
                  {t("saveTreatmentBtn")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
