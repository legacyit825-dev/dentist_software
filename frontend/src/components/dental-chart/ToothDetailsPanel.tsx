"use client"

import { useState, type FormEvent } from "react"
import { Activity, ClipboardList, FileText, Save, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"

import {
  CONDITION_META_MAP,
  decodeToothRecordCondition,
  encodeToothConditionPayload,
  ODONTOGRAM_CONDITIONS,
  resolveEffectiveToothCondition,
  stripRecordTags,
  SURFACE_SHORT_CODES,
  TOOTH_META_MAP,
  type OdontogramConditionId,
  type ToothSurfaceId,
} from "@/components/dental-chart/odontogramData"
import { ToothSurfaceSelector } from "@/components/dental-chart/ToothSurfaceSelector"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type {
  DjangoServiceDto,
  DjangoToothRecordDto,
  DjangoTreatmentDto,
  DjangoVisitDto,
} from "@/services/clinicApiService"

interface ToothDetailsPanelProps {
  focusedTooth: number | null
  selectedTeeth: number[]
  onSelectFocusedTooth: (toothNumber: number) => void
  toothRecords: DjangoToothRecordDto[]
  treatments: DjangoTreatmentDto[]
  visits: DjangoVisitDto[]
  services: DjangoServiceDto[]
  canClinicalWrite: boolean
  isSavingCondition: boolean
  onSaveCondition: (input: {
    toothNumbers: number[]
    condition: string
    surface: string | null
    visitId: number | null
    notes: string
  }) => Promise<void>
  onDeleteToothRecord: (recordId: number) => Promise<void>
}

function ToothConditionFormInner({
  focusedTooth,
  selectedTeeth,
  initialCondition,
  visits,
  arch,
  side,
  isSavingCondition,
  onSaveCondition,
}: {
  focusedTooth: number
  selectedTeeth: number[]
  initialCondition: OdontogramConditionId
  visits: DjangoVisitDto[]
  arch: "upper" | "lower"
  side: "right" | "left"
  isSavingCondition: boolean
  onSaveCondition: ToothDetailsPanelProps["onSaveCondition"]
}) {
  const t = useTranslations("DashboardPages.odontogram")
  const [conditionId, setConditionId] =
    useState<OdontogramConditionId>(initialCondition)
  const [surfaces, setSurfaces] = useState<ToothSurfaceId[]>([])
  const [visitId, setVisitId] = useState("")
  const [notes, setNotes] = useState("")
  const [applyToAllSelected, setApplyToAllSelected] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSavingCondition) return
    const encoded = encodeToothConditionPayload(conditionId, surfaces, notes)
    const targetTeeth =
      applyToAllSelected && selectedTeeth.length > 1
        ? selectedTeeth
        : [focusedTooth]

    await onSaveCondition({
      toothNumbers: targetTeeth,
      condition: encoded.condition,
      surface: encoded.surface,
      visitId: visitId ? Number(visitId) : null,
      notes: encoded.notes,
    })
    setNotes("")
    setSurfaces([])
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
    >
      <p className="text-xs font-semibold tracking-wider text-[#16324F] uppercase">
        {t("updateConditionTitle")}
      </p>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="odont-cond" className="text-xs text-[#16324F]">
            {t("conditionLabel")}
          </Label>
          <select
            id="odont-cond"
            value={conditionId}
            onChange={(e) =>
              setConditionId(e.target.value as OdontogramConditionId)
            }
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#16324F] outline-none focus-visible:border-[#087E8B]"
          >
            {ODONTOGRAM_CONDITIONS.map((cond) => (
              <option key={cond.id} value={cond.id}>
                [{cond.code}] {t(`conditions.${cond.id}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="odont-visit" className="text-xs text-[#16324F]">
            {t("visitOptional")}
          </Label>
          <select
            id="odont-visit"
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
      </div>

      <ToothSurfaceSelector
        selectedSurfaces={surfaces}
        arch={arch}
        side={side}
        onChange={setSurfaces}
        disabled={isSavingCondition}
      />

      <div className="space-y-1">
        <Label htmlFor="odont-cond-notes" className="text-xs text-[#16324F]">
          {t("findingNotesLabel")}
        </Label>
        <Input
          id="odont-cond-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t("findingNotesPlaceholder")}
          className="h-9 border-[#E2E8F0] bg-white text-xs"
        />
      </div>

      {selectedTeeth.length > 1 ? (
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#16324F]">
          <input
            type="checkbox"
            checked={applyToAllSelected}
            onChange={(e) => setApplyToAllSelected(e.target.checked)}
            className="size-4 accent-[#087E8B]"
          />
          <span>
            {t("applyConditionToAll", { count: selectedTeeth.length })}
          </span>
        </label>
      ) : null}

      <Button
        type="submit"
        disabled={isSavingCondition}
        className="h-9 w-full bg-[#16324F] text-xs font-medium text-white hover:bg-[#16324F]/90"
      >
        <Save className="size-3.5" />
        <span>
          {isSavingCondition ? t("savingCondition") : t("saveConditionBtn")}
        </span>
      </Button>
    </form>
  )
}

export function ToothDetailsPanel({
  focusedTooth,
  selectedTeeth,
  onSelectFocusedTooth,
  toothRecords,
  treatments,
  visits,
  services,
  canClinicalWrite,
  isSavingCondition,
  onSaveCondition,
  onDeleteToothRecord,
}: ToothDetailsPanelProps) {
  const t = useTranslations("DashboardPages.odontogram")
  const serviceMap = new Map(services.map((s) => [s.id, s.name]))

  if (!focusedTooth || !TOOTH_META_MAP.has(focusedTooth)) {
    return (
      <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
        <CardHeader className="px-5 pb-2">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
            <Activity className="size-4 text-[#087E8B]" />
            <span>{t("toothInspectorTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5">
          <p className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#64748B]">
            {t("selectToothPrompt")}
          </p>
        </CardContent>
      </Card>
    )
  }

  const meta = TOOTH_META_MAP.get(focusedTooth)!
  const { conditionId, latestRecord, hasPendingTreatment } =
    resolveEffectiveToothCondition(focusedTooth, toothRecords, treatments)
  const conditionMeta =
    CONDITION_META_MAP.get(conditionId) ?? CONDITION_META_MAP.get("healthy")!

  const toothHistoryRecords = toothRecords.filter(
    (r) => Number(r.tooth_number) === focusedTooth
  )
  const toothTreatments = treatments.filter(
    (tx) => Number(tx.tooth_number) === focusedTooth
  )
  const hasCompletedTx = toothTreatments.some((tx) => tx.status === "completed")

  const statusKey =
    conditionId === "missing" || conditionId === "extracted"
      ? "absent"
      : hasPendingTreatment
        ? "activePlan"
        : conditionId === "cavity" ||
            conditionId === "fractured" ||
            conditionId === "impacted" ||
            conditionId === "requires_treatment"
          ? "needsCare"
          : hasCompletedTx || conditionId !== "healthy"
            ? "restored"
            : "healthy"

  const latestNotes = stripRecordTags(latestRecord?.notes)

  return (
    <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
      <CardHeader className="space-y-3 px-5 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-[#DFF5F5] px-2 py-0.5 font-mono text-xs font-bold text-[#087E8B]">
                #{meta.number}
              </span>
              <CardTitle className="text-base font-semibold text-[#16324F]">
                {t(`toothNames.${meta.nameKey}`)}
              </CardTitle>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">
              {t(`toothTypes.${meta.typeKey}`)} ·{" "}
              {meta.arch === "upper" ? t("upperJawTitle") : t("lowerJawTitle")} · Q
              {meta.quadrant}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span
              style={{
                backgroundColor: conditionMeta.badgeBgHex,
                color: conditionMeta.badgeTextHex,
                borderColor: conditionMeta.strokeHex,
              }}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold"
            >
              <span className="font-mono font-bold">{conditionMeta.code}</span>
              <span>{t(`conditions.${conditionId}`)}</span>
            </span>
            <Badge variant="outline" className="text-[10px]">
              {t(`toothStatus.${statusKey}`)}
            </Badge>
          </div>
        </div>

        {/* Selected Multi-Tooth Switcher Chips */}
        {selectedTeeth.length > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E2E8F0] pt-2.5 text-[11px]">
            <span className="font-medium text-[#64748B]">
              {t("selectedCountLabel", { count: selectedTeeth.length })}:
            </span>
            {selectedTeeth.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => onSelectFocusedTooth(num)}
                className={`rounded-md border px-2 py-0.5 font-mono font-semibold transition-colors ${
                  num === focusedTooth
                    ? "border-[#087E8B] bg-[#087E8B] text-white"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#16324F] hover:border-[#087E8B]/60"
                }`}
              >
                #{num}
              </button>
            ))}
          </div>
        ) : null}

        {latestNotes ? (
          <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#16324F]">
            <strong className="text-[#64748B]">{t("latestNoteLabel")}:</strong>{" "}
            {latestNotes}
          </p>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-4 px-5">
        {/* Condition Updater */}
        {canClinicalWrite ? (
          <ToothConditionFormInner
            key={`tooth-${focusedTooth}-${latestRecord?.id ?? "none"}`}
            focusedTooth={focusedTooth}
            selectedTeeth={selectedTeeth}
            initialCondition={conditionId}
            visits={visits}
            arch={meta.arch}
            side={meta.side}
            isSavingCondition={isSavingCondition}
            onSaveCondition={onSaveCondition}
          />
        ) : null}

        {/* Treatments on This Tooth */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16324F]">
            <ClipboardList className="size-3.5 text-[#087E8B]" />
            <span>
              {t("toothTreatmentsTitle", { count: toothTreatments.length })}
            </span>
          </div>
          {toothTreatments.length === 0 ? (
            <p className="text-xs text-[#64748B]">{t("noToothTreatments")}</p>
          ) : (
            <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
              {toothTreatments.map((tx) => (
                <div
                  key={tx.id}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#16324F]">
                      {serviceMap.get(tx.service) ?? `#${tx.service}`}
                    </span>
                    <Badge
                      variant={tx.status === "completed" ? "default" : "outline"}
                    >
                      {t(`treatmentStatuses.${tx.status}`)}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[#087E8B]">
                    ${tx.cost} · {tx.planned_on ?? tx.created_at.slice(0, 10)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Clinical Findings History */}
        <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16324F]">
            <FileText className="size-3.5 text-[#087E8B]" />
            <span>
              {t("findingsHistoryTitle", { count: toothHistoryRecords.length })}
            </span>
          </div>
          {toothHistoryRecords.length === 0 ? (
            <p className="text-xs text-[#64748B]">{t("noFindingsHistory")}</p>
          ) : (
            <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
              {toothHistoryRecords.map((rec) => {
                const decodedCond = decodeToothRecordCondition(rec)
                const cleanNotes = stripRecordTags(rec.notes)
                const surfaceLabel = rec.surface
                  ? SURFACE_SHORT_CODES[
                      rec.surface as keyof typeof SURFACE_SHORT_CODES
                    ] ?? rec.surface
                  : null
                return (
                  <div
                    key={rec.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#16324F]">
                          {t(`conditions.${decodedCond}`)}
                        </span>
                        {surfaceLabel ? (
                          <Badge variant="outline" className="text-[10px]">
                            {surfaceLabel}
                          </Badge>
                        ) : null}
                      </div>
                      {cleanNotes ? (
                        <p className="text-[#64748B]">{cleanNotes}</p>
                      ) : null}
                      <p className="text-[10px] text-[#64748B]">
                        {new Date(rec.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {canClinicalWrite ? (
                      <button
                        type="button"
                        onClick={() => void onDeleteToothRecord(rec.id)}
                        aria-label={t("removeFindingAria")}
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded text-[#64748B] hover:bg-[#DFF5F5] hover:text-[#16324F]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
