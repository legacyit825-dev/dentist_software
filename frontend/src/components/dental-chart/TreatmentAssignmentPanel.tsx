"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Pencil,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react"
import { useTranslations } from "next-intl"

import {
  decodeTreatmentSurfaces,
  encodeTreatmentNotesWithSurfaces,
  SURFACE_SHORT_CODES,
  TOOTH_META_MAP,
  type ToothSurfaceId,
} from "@/components/dental-chart/odontogramData"
import { ToothSurfaceSelector } from "@/components/dental-chart/ToothSurfaceSelector"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type {
  DjangoFollowUpDto,
  DjangoServiceDto,
  DjangoStaffDto,
  DjangoTreatmentDto,
  DjangoTreatmentStatus,
  DjangoVisitDto,
} from "@/services/clinicApiService"

interface TreatmentAssignmentPanelProps {
  patientId: number | null
  selectedTeeth: number[]
  focusedTooth: number | null
  services: DjangoServiceDto[]
  treatments: DjangoTreatmentDto[]
  followUps: DjangoFollowUpDto[]
  visits: DjangoVisitDto[]
  staffList: DjangoStaffDto[]
  currentUserId: string
  currentUserName: string
  canManageStaff: boolean
  canWriteTreatments: boolean
  canWriteBilling: boolean
  isBusy: boolean
  isCreatingInvoice: boolean
  isSchedulingFollowUp: boolean
  lastCreatedInvoiceNumber: string
  editingTreatment: DjangoTreatmentDto | null
  onSetEditingTreatment: (tx: DjangoTreatmentDto | null) => void
  onCreateTreatments: (input: {
    toothNumbers: number[]
    serviceId: number
    dentistId: number
    visitId: number | null
    status: DjangoTreatmentStatus
    cost: string
    plannedOn: string
    notes: string
    followupAdvice: string
  }) => Promise<void>
  onUpdateTreatment: (
    treatmentId: number,
    updates: {
      service: number
      tooth_number: string
      dentist: number
      visit: number | null
      status: DjangoTreatmentStatus
      cost: string
      planned_on: string | null
      notes: string
      followup_advice: string
    }
  ) => Promise<void>
  onChangeTreatmentStatus: (
    treatmentId: number,
    status: DjangoTreatmentStatus
  ) => Promise<void>
  onDeleteTreatment: (treatmentId: number) => Promise<void>
  onCreateInvoiceFromTreatments: (treatments: DjangoTreatmentDto[]) => Promise<void>
  onCreateFollowUp: (input: {
    visitId: number | null
    suggestedDate: string
    reason: string
  }) => Promise<void>
}

function TreatmentFormInner({
  patientId,
  selectedTeeth,
  focusedTooth,
  services,
  visits,
  staffList,
  currentUserId,
  currentUserName,
  canManageStaff,
  isBusy,
  editingTreatment,
  onCancelEdit,
  onCreateTreatments,
  onUpdateTreatment,
}: {
  patientId: number
  selectedTeeth: number[]
  focusedTooth: number | null
  services: DjangoServiceDto[]
  visits: DjangoVisitDto[]
  staffList: DjangoStaffDto[]
  currentUserId: string
  currentUserName: string
  canManageStaff: boolean
  isBusy: boolean
  editingTreatment: DjangoTreatmentDto | null
  onCancelEdit: () => void
  onCreateTreatments: TreatmentAssignmentPanelProps["onCreateTreatments"]
  onUpdateTreatment: TreatmentAssignmentPanelProps["onUpdateTreatment"]
}) {
  const t = useTranslations("DashboardPages.odontogram")
  const tCommon = useTranslations("DashboardPages.common")
  const activeServices = services.filter((s) => s.is_active)
  const defaultService = activeServices[0] ?? services[0]

  const decodedEdit = editingTreatment
    ? decodeTreatmentSurfaces(editingTreatment.notes)
    : { surfaces: [] as ToothSurfaceId[], cleanNotes: "" }

  const [serviceId, setServiceId] = useState(
    editingTreatment
      ? String(editingTreatment.service)
      : defaultService
        ? String(defaultService.id)
        : ""
  )
  const [dentistId, setDentistId] = useState(
    editingTreatment ? String(editingTreatment.dentist) : currentUserId
  )
  const [visitId, setVisitId] = useState(
    editingTreatment?.visit ? String(editingTreatment.visit) : ""
  )
  const [cost, setCost] = useState(
    editingTreatment ? editingTreatment.cost : defaultService?.price ?? "0.00"
  )
  const [status, setStatus] = useState<DjangoTreatmentStatus>(
    editingTreatment ? editingTreatment.status : "planned"
  )
  const [plannedOn, setPlannedOn] = useState(
    editingTreatment?.planned_on ?? new Date().toISOString().slice(0, 10)
  )
  const [surfaces, setSurfaces] = useState<ToothSurfaceId[]>(
    decodedEdit.surfaces
  )
  const [notes, setNotes] = useState(decodedEdit.cleanNotes)
  const [followupAdvice, setFollowupAdvice] = useState(
    editingTreatment?.followup_advice ?? ""
  )
  const [editToothNumber, setEditToothNumber] = useState(
    editingTreatment?.tooth_number ?? ""
  )
  const [validationError, setValidationError] = useState("")

  const serviceMap = new Map(services.map((s) => [s.id, s]))

  function handleServiceChange(nextId: string) {
    setServiceId(nextId)
    const svc = serviceMap.get(Number(nextId))
    if (svc && !editingTreatment) {
      setCost(svc.price)
    } else if (svc) {
      setCost(svc.price)
    }
    if (validationError) setValidationError("")
  }

  const orientedTooth =
    (editingTreatment && Number(editingTreatment.tooth_number)) ||
    focusedTooth ||
    selectedTeeth[0] ||
    1
  const orientedMeta = TOOTH_META_MAP.get(orientedTooth)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isBusy || !patientId) return

    if (!serviceId) {
      setValidationError(t("errServiceRequired"))
      return
    }
    const costNum = Number(cost)
    if (Number.isNaN(costNum) || costNum < 0) {
      setValidationError(t("errValidCost"))
      return
    }

    const encodedNotes = encodeTreatmentNotesWithSurfaces(surfaces, notes)

    if (editingTreatment) {
      setValidationError("")
      await onUpdateTreatment(editingTreatment.id, {
        service: Number(serviceId),
        tooth_number: editToothNumber.trim(),
        dentist: Number(dentistId || currentUserId),
        visit: visitId ? Number(visitId) : null,
        status,
        cost: costNum.toFixed(2),
        planned_on: plannedOn || null,
        notes: encodedNotes,
        followup_advice: followupAdvice.trim(),
      })
      return
    }

    const targetTeeth =
      selectedTeeth.length > 0
        ? selectedTeeth
        : focusedTooth
          ? [focusedTooth]
          : []

    if (targetTeeth.length === 0) {
      setValidationError(t("errSelectTooth"))
      return
    }

    setValidationError("")
    await onCreateTreatments({
      toothNumbers: targetTeeth,
      serviceId: Number(serviceId),
      dentistId: Number(dentistId || currentUserId),
      visitId: visitId ? Number(visitId) : null,
      status,
      cost: costNum.toFixed(2),
      plannedOn: plannedOn || new Date().toISOString().slice(0, 10),
      notes: encodedNotes,
      followupAdvice: followupAdvice.trim(),
    })
    setSurfaces([])
    setNotes("")
    setFollowupAdvice("")
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Selected Teeth Target Display */}
      {editingTreatment ? (
        <div className="space-y-1.5">
          <Label htmlFor="tx-edit-tooth" className="text-xs text-[#16324F]">
            {t("toothNumberLabel")}
          </Label>
          <Input
            id="tx-edit-tooth"
            value={editToothNumber}
            onChange={(e) => setEditToothNumber(e.target.value)}
            maxLength={3}
            className="h-9 border-[#E2E8F0] bg-white text-xs"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/45 px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-[#16324F]">
            {t("targetTeethLabel")}:{" "}
          </span>
          {selectedTeeth.length > 0 ? (
            <span className="inline-flex flex-wrap gap-1 align-middle">
              {selectedTeeth.map((num) => (
                <Badge key={num} className="font-mono text-[10px]">
                  #{num}
                </Badge>
              ))}
            </span>
          ) : (
            <span className="text-[#64748B]">{t("noTeethSelectedShort")}</span>
          )}
        </div>
      )}

      {/* Treatment Type & Cost */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="tx-service" className="text-xs text-[#16324F]">
            {t("treatmentTypeLabel")}
          </Label>
          <select
            id="tx-service"
            value={serviceId}
            onChange={(e) => handleServiceChange(e.target.value)}
            required
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#16324F] outline-none focus-visible:border-[#087E8B]"
          >
            <option value="">{t("selectTreatmentType")}</option>
            {activeServices.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name} (${svc.price})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tx-cost" className="text-xs text-[#16324F]">
            {t("treatmentCostLabel")}
          </Label>
          <Input
            id="tx-cost"
            type="number"
            min="0"
            step="0.01"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="h-9 border-[#E2E8F0] bg-white text-xs"
            required
          />
        </div>
      </div>

      {/* Surface Selector */}
      <div className="space-y-1.5">
        <Label className="text-xs text-[#16324F]">
          {t("surfaceSelectorLabel")}
        </Label>
        <ToothSurfaceSelector
          selectedSurfaces={surfaces}
          arch={orientedMeta?.arch}
          side={orientedMeta?.side}
          onChange={setSurfaces}
          disabled={isBusy}
        />
      </div>

      {/* Status, Date & Dentist */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="tx-status" className="text-xs text-[#16324F]">
            {t("treatmentStatusLabel")}
          </Label>
          <select
            id="tx-status"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as DjangoTreatmentStatus)
            }
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#16324F] outline-none focus-visible:border-[#087E8B]"
          >
            <option value="planned">{t("treatmentStatuses.planned")}</option>
            <option value="in_progress">
              {t("treatmentStatuses.in_progress")}
            </option>
            <option value="completed">{t("treatmentStatuses.completed")}</option>
            <option value="cancelled">{t("treatmentStatuses.cancelled")}</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tx-date" className="text-xs text-[#16324F]">
            {t("treatmentDateLabel")}
          </Label>
          <Input
            id="tx-date"
            type="date"
            value={plannedOn}
            onChange={(e) => setPlannedOn(e.target.value)}
            className="h-9 border-[#E2E8F0] bg-white text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tx-dentist" className="text-xs text-[#16324F]">
            {t("dentistLabel")}
          </Label>
          {canManageStaff && staffList.length > 0 ? (
            <select
              id="tx-dentist"
              value={dentistId}
              onChange={(e) => setDentistId(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#16324F] outline-none focus-visible:border-[#087E8B]"
            >
              {staffList.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          ) : (
            <Input
              id="tx-dentist"
              value={currentUserName || `#${currentUserId}`}
              readOnly
              className="h-9 border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#64748B]"
            />
          )}
        </div>
      </div>

      {/* Optional Visit Link */}
      {visits.length > 0 ? (
        <div className="space-y-1.5">
          <Label htmlFor="tx-visit" className="text-xs text-[#16324F]">
            {t("visitOptional")}
          </Label>
          <select
            id="tx-visit"
            value={visitId}
            onChange={(e) => setVisitId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#16324F] outline-none focus-visible:border-[#087E8B]"
          >
            <option value="">{t("noLinkedVisit")}</option>
            {visits.map((v) => (
              <option key={v.id} value={v.id}>
                {v.visit_date} · {v.chief_complaint || v.diagnosis || `#${v.id}`}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {/* Dentist Notes & Follow-Up */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tx-notes" className="text-xs text-[#16324F]">
            {t("dentistNotesLabel")}
          </Label>
          <Textarea
            id="tx-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("dentistNotesPlaceholder")}
            className="border-[#E2E8F0] bg-white text-xs"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tx-advice" className="text-xs text-[#16324F]">
            {t("followupAdviceLabel")}
          </Label>
          <Textarea
            id="tx-advice"
            rows={2}
            value={followupAdvice}
            onChange={(e) => setFollowupAdvice(e.target.value)}
            placeholder={t("followupAdvicePlaceholder")}
            className="border-[#E2E8F0] bg-white text-xs"
          />
        </div>
      </div>

      {validationError ? (
        <p
          role="alert"
          className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
        >
          {validationError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {editingTreatment ? (
          <Button
            type="button"
            variant="outline"
            onClick={onCancelEdit}
            className="h-9 border-[#E2E8F0] px-4 text-xs text-[#16324F]"
          >
            {tCommon("cancel")}
          </Button>
        ) : null}
        <Button
          type="submit"
          disabled={isBusy}
          className="h-9 bg-[#087E8B] px-5 text-xs font-medium text-white hover:bg-[#087E8B]/90"
        >
          <Plus className="size-3.5" />
          <span>
            {isBusy
              ? tCommon("saving")
              : editingTreatment
                ? t("updateTreatmentBtn")
                : selectedTeeth.length > 1
                  ? t("savePlanMultiBtn", { count: selectedTeeth.length })
                  : t("savePlanBtn")}
          </span>
        </Button>
      </div>
    </form>
  )
}

export function TreatmentAssignmentPanel(props: TreatmentAssignmentPanelProps) {
  const {
    patientId,
    selectedTeeth,
    focusedTooth,
    services,
    treatments,
    followUps,
    visits,
    staffList,
    currentUserId,
    currentUserName,
    canManageStaff,
    canWriteTreatments,
    canWriteBilling,
    isBusy,
    isCreatingInvoice,
    isSchedulingFollowUp,
    lastCreatedInvoiceNumber,
    editingTreatment,
    onSetEditingTreatment,
    onCreateTreatments,
    onUpdateTreatment,
    onChangeTreatmentStatus,
    onDeleteTreatment,
    onCreateInvoiceFromTreatments,
    onCreateFollowUp,
  } = props

  const t = useTranslations("DashboardPages.odontogram")
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [followUpDate, setFollowUpDate] = useState(() => {
    const nextWeek = new Date(Date.now() + 7 * 86400_000)
    return nextWeek.toISOString().slice(0, 10)
  })
  const [followUpReason, setFollowUpReason] = useState("")
  const [followUpVisitId, setFollowUpVisitId] = useState("")
  const serviceMap = new Map(services.map((s) => [s.id, s.name]))

  const billableTreatments = treatments.filter(
    (tx) => tx.status !== "cancelled"
  )

  async function handleFollowUpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!followUpReason.trim() || !followUpDate || isSchedulingFollowUp) return
    await onCreateFollowUp({
      visitId: followUpVisitId ? Number(followUpVisitId) : null,
      suggestedDate: followUpDate,
      reason: followUpReason.trim(),
    })
    setFollowUpReason("")
  }

  // Summary metrics (computed dynamically from live DB treatments for current patient)
  const plannedCount = treatments.filter(
    (tx) => tx.status === "planned" || tx.status === "in_progress"
  ).length
  const completedCount = treatments.filter(
    (tx) => tx.status === "completed"
  ).length
  const pendingCount = treatments.filter(
    (tx) => tx.status !== "completed" && tx.status !== "cancelled"
  ).length
  const estimatedCost = treatments
    .filter((tx) => tx.status !== "cancelled")
    .reduce((sum, tx) => sum + (Number(tx.cost) || 0), 0)

  return (
    <div className="space-y-5">
      {/* Live Treatment Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="text-[11px] font-medium text-[#64748B]">
            {t("summarySelectedTeeth")}
          </p>
          <p className="mt-1 text-xl font-semibold text-[#16324F]">
            {selectedTeeth.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="text-[11px] font-medium text-[#64748B]">
            {t("summaryPlanned")}
          </p>
          <p className="mt-1 text-xl font-semibold text-[#087E8B]">
            {plannedCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="text-[11px] font-medium text-[#64748B]">
            {t("summaryCompleted")}
          </p>
          <p className="mt-1 text-xl font-semibold text-[#16324F]">
            {completedCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <p className="text-[11px] font-medium text-[#64748B]">
            {t("summaryPending")}
          </p>
          <p className="mt-1 text-xl font-semibold text-[#16324F]">
            {pendingCount}
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-[#087E8B]/30 bg-[#DFF5F5]/65 p-3.5 sm:col-span-1">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-[#087E8B]">
            <DollarSign className="size-3" />
            <span>{t("summaryTotalCost")}</span>
          </p>
          <p className="mt-1 text-xl font-semibold text-[#16324F]">
            ${estimatedCost.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Assignment / Edit Form */}
        {canWriteTreatments && patientId ? (
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0 xl:col-span-6">
            <CardHeader className="px-5 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <ClipboardCheck className="size-4 text-[#087E8B]" />
                <span>
                  {editingTreatment
                    ? t("editAssignmentTitle")
                    : t("assignTreatmentTitle")}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5">
              <TreatmentFormInner
                key={
                  editingTreatment
                    ? `edit-${editingTreatment.id}-${editingTreatment.updated_at}`
                    : `new-${patientId}-${focusedTooth ?? "none"}`
                }
                patientId={patientId}
                selectedTeeth={selectedTeeth}
                focusedTooth={focusedTooth}
                services={services}
                visits={visits}
                staffList={staffList}
                currentUserId={currentUserId}
                currentUserName={currentUserName}
                canManageStaff={canManageStaff}
                isBusy={isBusy}
                editingTreatment={editingTreatment}
                onCancelEdit={() => onSetEditingTreatment(null)}
                onCreateTreatments={onCreateTreatments}
                onUpdateTreatment={onUpdateTreatment}
              />
            </CardContent>
          </Card>
        ) : null}

        {/* Patient Treatment Plan List & History */}
        <Card
          className={`rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0 ${
            canWriteTreatments && patientId ? "xl:col-span-6" : "xl:col-span-12"
          }`}
        >
          <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
              <CheckCircle2 className="size-4 text-[#087E8B]" />
              <span>
                {t("patientPlanListTitle", { count: treatments.length })}
              </span>
            </CardTitle>

            {canWriteBilling ? (
              <div className="flex flex-wrap items-center gap-2">
                {lastCreatedInvoiceNumber ? (
                  <Link href="/dashboard/billing">
                    <Badge className="cursor-pointer font-mono text-[11px]">
                      {lastCreatedInvoiceNumber} · {t("openBillingLink")}
                    </Badge>
                  </Link>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={
                    isBusy ||
                    isCreatingInvoice ||
                    billableTreatments.length === 0
                  }
                  onClick={() =>
                    void onCreateInvoiceFromTreatments(billableTreatments)
                  }
                  className="h-8 border-[#087E8B]/40 bg-white px-3 text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                >
                  <Receipt className="size-3.5" />
                  <span>
                    {isCreatingInvoice
                      ? t("creatingInvoiceBtn")
                      : t("createInvoiceBtn")}
                  </span>
                </Button>
              </div>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-2.5 px-5">
            {treatments.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
                {t("noPatientTreatments")}
              </p>
            ) : (
              <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
                {treatments.map((tx) => {
                  const { surfaces, cleanNotes } = decodeTreatmentSurfaces(
                    tx.notes
                  )
                  const isCompleted = tx.status === "completed"
                  const isConfirmDelete = confirmDeleteId === tx.id
                  return (
                    <div
                      key={tx.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {tx.tooth_number ? (
                              <Badge className="font-mono text-[10px]">
                                #{tx.tooth_number}
                              </Badge>
                            ) : null}
                            <span className="text-sm font-semibold text-[#16324F]">
                              {serviceMap.get(tx.service) ?? `#${tx.service}`}
                            </span>
                            {surfaces.map((s) => (
                              <Badge
                                key={s}
                                variant="outline"
                                className="font-mono text-[10px]"
                              >
                                {SURFACE_SHORT_CODES[s]}
                              </Badge>
                            ))}
                          </div>
                          <p className="font-medium text-[#087E8B]">
                            ${tx.cost} ·{" "}
                            {tx.planned_on ?? tx.created_at.slice(0, 10)}
                          </p>
                          {cleanNotes ? (
                            <p className="text-[#64748B]">{cleanNotes}</p>
                          ) : null}
                        </div>

                        {canWriteTreatments ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              value={tx.status}
                              disabled={isBusy}
                              aria-label={`${t("treatmentStatusLabel")} ${tx.id}`}
                              onChange={(e) =>
                                void onChangeTreatmentStatus(
                                  tx.id,
                                  e.target.value as DjangoTreatmentStatus
                                )
                              }
                              className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#16324F]"
                            >
                              <option value="planned">
                                {t("treatmentStatuses.planned")}
                              </option>
                              <option value="in_progress">
                                {t("treatmentStatuses.in_progress")}
                              </option>
                              <option value="completed">
                                {t("treatmentStatuses.completed")}
                              </option>
                              <option value="cancelled">
                                {t("treatmentStatuses.cancelled")}
                              </option>
                            </select>

                            {!isCompleted ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isBusy}
                                  onClick={() => onSetEditingTreatment(tx)}
                                  className="h-8 border-[#E2E8F0] px-2 text-xs text-[#16324F]"
                                >
                                  <Pencil className="size-3.5 text-[#087E8B]" />
                                </Button>
                                {isConfirmDelete ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={async () => {
                                      await onDeleteTreatment(tx.id)
                                      setConfirmDeleteId(null)
                                    }}
                                    className="h-8 bg-[#16324F] px-2.5 text-[11px] text-white"
                                  >
                                    {t("confirmRemoveBtn")}
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={isBusy}
                                    onClick={() => setConfirmDeleteId(tx.id)}
                                    aria-label={t("removeTreatmentAria")}
                                    className="h-8 border-[#E2E8F0] px-2 text-xs text-[#64748B]"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                )}
                              </>
                            ) : null}
                          </div>
                        ) : (
                          <Badge
                            variant={isCompleted ? "default" : "outline"}
                          >
                            {t(`treatmentStatuses.${tx.status}`)}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Patient Follow-Up Schedule Integration (/v1/treatments/follow-ups/) */}
      {patientId ? (
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
          <CardHeader className="px-5 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
              <CalendarPlus className="size-4 text-[#087E8B]" />
              <span>{t("followUpSectionTitle", { count: followUps.length })}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 px-5 lg:grid-cols-12">
            {canWriteTreatments ? (
              <form
                onSubmit={handleFollowUpSubmit}
                className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 lg:col-span-5"
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="fu-date" className="text-xs text-[#16324F]">
                      {t("followUpDateLabel")}
                    </Label>
                    <Input
                      id="fu-date"
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="h-8 border-[#E2E8F0] bg-white text-xs"
                      required
                    />
                  </div>
                  {visits.length > 0 ? (
                    <div className="space-y-1">
                      <Label htmlFor="fu-visit" className="text-xs text-[#16324F]">
                        {t("visitOptional")}
                      </Label>
                      <select
                        id="fu-visit"
                        value={followUpVisitId}
                        onChange={(e) => setFollowUpVisitId(e.target.value)}
                        className="h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-xs text-[#16324F]"
                      >
                        <option value="">{t("noLinkedVisit")}</option>
                        {visits.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.visit_date}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="fu-reason" className="text-xs text-[#16324F]">
                    {t("followUpReasonLabel")}
                  </Label>
                  <Input
                    id="fu-reason"
                    value={followUpReason}
                    onChange={(e) => setFollowUpReason(e.target.value)}
                    placeholder={t("followUpReasonPlaceholder")}
                    className="h-8 border-[#E2E8F0] bg-white text-xs"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSchedulingFollowUp}
                  className="h-8 w-full bg-[#16324F] text-xs text-white hover:bg-[#16324F]/90"
                >
                  {isSchedulingFollowUp
                    ? t("schedulingFollowUp")
                    : t("scheduleFollowUpBtn")}
                </Button>
              </form>
            ) : null}

            <div
              className={`space-y-2 ${
                canWriteTreatments ? "lg:col-span-7" : "lg:col-span-12"
              }`}
            >
              {followUps.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
                  {t("noFollowUps")}
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] px-3.5">
                  {followUps.map((fu) => (
                    <div
                      key={fu.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#16324F]">
                          {fu.reason}
                        </p>
                        <p className="text-[#64748B]">{fu.suggested_date}</p>
                      </div>
                      <Badge variant="outline">{fu.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
