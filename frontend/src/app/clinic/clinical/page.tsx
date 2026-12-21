"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { FilePlus2, Grid2x2, Layers } from "lucide-react"
import { useTranslations } from "next-intl"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import {
  decodeToothRecordCondition,
  encodeToothConditionPayload,
  ODONTOGRAM_CONDITIONS,
  stripRecordTags,
  TOOTH_SURFACES,
  type OdontogramConditionId,
  type ToothSurfaceId,
} from "@/components/dental-chart/odontogramData"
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
import { clinicApiService } from "@/services/clinicApiService"

export default function ClinicClinicalRecordsPage() {
  const t = useTranslations("DashboardPages.clinical")
  const tOdont = useTranslations("DashboardPages.odontogram")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")
  const canWrite = hasPermission(session?.activeRole, "clinical:write", activeClinic)

  const [visitDialogOpen, setVisitDialogOpen] = useState(false)
  const [toothDialogOpen, setToothDialogOpen] = useState(false)

  const [visitPatientId, setVisitPatientId] = useState("")
  const [visitDentistId, setVisitDentistId] = useState(session?.userId ?? "")
  const [visitDate, setVisitDate] = useState(new Date().toISOString().slice(0, 10))
  const [chiefComplaint, setChiefComplaint] = useState("")
  const [diagnosis, setDiagnosis] = useState("")
  const [visitNotes, setVisitNotes] = useState("")

  const [toothPatientId, setToothPatientId] = useState("")
  const [toothNumber, setToothNumber] = useState("19")
  const [surface, setSurface] = useState<"" | ToothSurfaceId>("occlusal")
  const [condition, setCondition] = useState<OdontogramConditionId>("cavity")
  const [toothNotes, setToothNotes] = useState("")

  const { data: visits = [] } = useQuery({
    queryKey: ["clinic", clinicId, "visits"],
    queryFn: () => clinicApiService.getVisits(),
    enabled: Boolean(session && clinicId),
  })

  const { data: toothRecords = [] } = useQuery({
    queryKey: ["clinic", clinicId, "tooth-records"],
    queryFn: () => clinicApiService.getToothRecords(),
    enabled: Boolean(session && clinicId),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const patientMap = new Map(
    patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])
  )

  async function handleCreateVisit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!visitPatientId || !visitDentistId) return
    await clinicApiService.createVisit({
      patient: Number(visitPatientId),
      dentist: Number(visitDentistId),
      visit_date: visitDate,
      chief_complaint: chiefComplaint.trim(),
      diagnosis: diagnosis.trim(),
      notes: visitNotes.trim(),
    })
    setChiefComplaint("")
    setDiagnosis("")
    setVisitNotes("")
    setVisitDialogOpen(false)
    await queryClient.invalidateQueries({ queryKey: ["clinic", clinicId, "visits"] })
  }

  async function handleCreateToothRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!toothPatientId || !toothNumber.trim()) return
    const encoded = encodeToothConditionPayload(
      condition,
      surface ? [surface] : [],
      toothNotes
    )
    await clinicApiService.createToothRecord({
      patient: Number(toothPatientId),
      tooth_number: toothNumber.trim(),
      surface: encoded.surface,
      condition: encoded.condition,
      notes: encoded.notes,
    })
    setToothNotes("")
    setToothDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "tooth-records"],
    })
  }

  return (
    <ProtectedRouteGuard requiredPermission="clinical:read" requireClinicSelection>
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/treatment-plans">
              <Button
                type="button"
                variant="outline"
                className="h-9 border-[#E2E8F0] bg-white px-3.5 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
              >
                <Grid2x2 className="size-4 text-[#087E8B]" />
                <span>{tOdont("openChartBtn")}</span>
              </Button>
            </Link>
            {canWrite ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!visitPatientId && patients[0]) setVisitPatientId(String(patients[0].id))
                    if (!visitDentistId && session?.userId) setVisitDentistId(session.userId)
                    setVisitDialogOpen(true)
                  }}
                  className="h-9 border-[#087E8B] bg-white px-3.5 text-xs font-medium text-[#087E8B] hover:bg-[#DFF5F5]"
                >
                  <FilePlus2 className="size-4" />
                  <span>{t("logVisitBtn")}</span>
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    if (!toothPatientId && patients[0]) setToothPatientId(String(patients[0].id))
                    setToothDialogOpen(true)
                  }}
                  className="h-9 bg-[#087E8B] px-3.5 text-xs font-medium text-white hover:bg-[#087E8B]/90"
                >
                  <Layers className="size-4" />
                  <span>{t("addToothBtn")}</span>
                </Button>
              </>
            ) : null}
          </div>
        }
      >
        <div className="space-y-6">
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                {t("visitsTitle", { count: visits.length })}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              {visits.length === 0 ? (
                <p className="text-sm text-[#64748B]">{t("noVisits")}</p>
              ) : (
                visits.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#16324F]">
                        {patientMap.get(v.patient) ??
                          `${tCommon("patient")} #${v.patient}`}
                      </span>
                      <span className="text-xs text-[#64748B]">
                        {t("dentistMeta", {
                          date: v.visit_date,
                          dentist: v.dentist,
                        })}
                      </span>
                    </div>
                    {v.chief_complaint ? (
                      <p className="mt-1.5 text-xs text-[#16324F]">
                        {t("complaintPrefix")} {v.chief_complaint}
                      </p>
                    ) : null}
                    {v.diagnosis ? (
                      <p className="mt-1 text-xs font-medium text-[#087E8B]">
                        {t("diagnosisPrefix")} {v.diagnosis}
                      </p>
                    ) : null}
                    {v.notes ? (
                      <p className="mt-1 text-xs text-[#64748B]">{v.notes}</p>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                {t("toothRecordsTitle", { count: toothRecords.length })}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              {toothRecords.length === 0 ? (
                <p className="text-sm text-[#64748B]">{t("noToothRecords")}</p>
              ) : (
                toothRecords.map((tr) => {
                  const decodedCond = decodeToothRecordCondition(tr)
                  const cleanNotes = stripRecordTags(tr.notes)
                  return (
                    <div
                      key={tr.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/dashboard/treatment-plans?patientId=${tr.patient}`}
                            className="text-sm font-semibold text-[#16324F] hover:text-[#087E8B] hover:underline"
                          >
                            {patientMap.get(tr.patient) ??
                              `${tCommon("patient")} #${tr.patient}`}
                          </Link>
                          <Badge>{t("toothBadge", { num: tr.tooth_number })}</Badge>
                          {tr.surface ? (
                            <Badge variant="outline">
                              {tr.surface === "whole"
                                ? "whole"
                                : tOdont(`surfaces.${tr.surface}` as never)}
                            </Badge>
                          ) : null}
                        </div>
                        <span className="text-xs font-medium text-[#087E8B]">
                          {tOdont(`conditions.${decodedCond}`)}
                        </span>
                      </div>
                      {cleanNotes ? (
                        <p className="mt-2 text-xs text-[#64748B]">{cleanNotes}</p>
                      ) : null}
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Log Visit Dialog */}
        <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("logVisitTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("logVisitDesc")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateVisit} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="vis-pat">{t("patientRequired")}</Label>
                <select
                  id="vis-pat"
                  value={visitPatientId}
                  onChange={(e) => setVisitPatientId(e.target.value)}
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="vis-den">{t("dentistIdRequired")}</Label>
                  <Input
                    id="vis-den"
                    type="number"
                    value={visitDentistId}
                    onChange={(e) => setVisitDentistId(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="vis-date">{t("visitDateRequired")}</Label>
                  <Input
                    id="vis-date"
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vis-cc">{t("chiefComplaint")}</Label>
                <Input
                  id="vis-cc"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vis-dx">{t("diagnosisLabel")}</Label>
                <Input
                  id="vis-dx"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vis-notes">{t("clinicalNotesLabel")}</Label>
                <Textarea
                  id="vis-notes"
                  rows={3}
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setVisitDialogOpen(false)}
                >
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  {t("saveVisitBtn")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Add Tooth Record Dialog */}
        <Dialog open={toothDialogOpen} onOpenChange={setToothDialogOpen}>
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("addToothTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("addToothDesc")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateToothRecord} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tr-pat">{t("patientRequired")}</Label>
                <select
                  id="tr-pat"
                  value={toothPatientId}
                  onChange={(e) => setToothPatientId(e.target.value)}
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tr-num">{t("toothRequired")}</Label>
                  <Input
                    id="tr-num"
                    value={toothNumber}
                    onChange={(e) => setToothNumber(e.target.value)}
                    placeholder="19"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tr-surf">{t("surfaceLabel")}</Label>
                  <select
                    id="tr-surf"
                    value={surface}
                    onChange={(e) =>
                      setSurface(e.target.value as "" | ToothSurfaceId)
                    }
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                  >
                    <option value="">—</option>
                    {TOOTH_SURFACES.map((s) => (
                      <option key={s} value={s}>
                        {tOdont(`surfaces.${s}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tr-cond">{t("conditionRequired")}</Label>
                <select
                  id="tr-cond"
                  value={condition}
                  onChange={(e) =>
                    setCondition(e.target.value as OdontogramConditionId)
                  }
                  required
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                >
                  {ODONTOGRAM_CONDITIONS.map((cond) => (
                    <option key={cond.id} value={cond.id}>
                      [{cond.code}] {tOdont(`conditions.${cond.id}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tr-notes">{tCommon("notes")}</Label>
                <Textarea
                  id="tr-notes"
                  rows={2}
                  value={toothNotes}
                  onChange={(e) => setToothNotes(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setToothDialogOpen(false)}
                >
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  {t("saveRecordBtn")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
