"use client"

import { CheckSquare, Eraser, Layers } from "lucide-react"
import { useTranslations } from "next-intl"

import {
  LOWER_LEFT_TEETH,
  LOWER_RIGHT_TEETH,
  ODONTOGRAM_CONDITIONS,
  resolveEffectiveToothCondition,
  TOOTH_META_MAP,
  UPPER_LEFT_TEETH,
  UPPER_RIGHT_TEETH,
} from "@/components/dental-chart/odontogramData"
import { ToothSvg } from "@/components/dental-chart/ToothSvg"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type {
  DjangoToothRecordDto,
  DjangoTreatmentDto,
} from "@/services/clinicApiService"

interface OdontogramChartProps {
  selectedTeeth: number[]
  multiSelectMode: boolean
  onToggleMultiSelect: () => void
  onToothClick: (toothNumber: number) => void
  onClearSelection: () => void
  toothRecords: DjangoToothRecordDto[]
  treatments: DjangoTreatmentDto[]
}

export function OdontogramChart({
  selectedTeeth,
  multiSelectMode,
  onToggleMultiSelect,
  onToothClick,
  onClearSelection,
  toothRecords,
  treatments,
}: OdontogramChartProps) {
  const t = useTranslations("DashboardPages.odontogram")

  function renderTooth(toothNumber: number) {
    const meta = TOOTH_META_MAP.get(toothNumber)!
    const { conditionId, hasPendingTreatment } = resolveEffectiveToothCondition(
      toothNumber,
      toothRecords,
      treatments
    )
    const toothTreatments = treatments.filter(
      (tx) => Number(tx.tooth_number) === toothNumber && tx.status !== "cancelled"
    )
    const condLabel = t(`conditions.${conditionId}`)
    const toothName = t(`toothNames.${meta.nameKey}`)

    return (
      <ToothSvg
        key={toothNumber}
        toothNumber={toothNumber}
        arch={meta.arch}
        morphology={meta.morphology}
        conditionId={conditionId}
        selected={selectedTeeth.includes(toothNumber)}
        hasPendingTreatment={hasPendingTreatment}
        treatmentCount={toothTreatments.length}
        title={`#${toothNumber} ${toothName} — ${condLabel}`}
        onClick={() => onToothClick(toothNumber)}
      />
    )
  }

  return (
    <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
      <CardHeader className="flex flex-col gap-3 px-5 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold text-[#16324F]">
            {t("chartTitle")}
          </CardTitle>
          <p className="mt-0.5 text-xs text-[#64748B]">{t("chartSubtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={multiSelectMode ? "default" : "outline"}
            onClick={onToggleMultiSelect}
            className={
              multiSelectMode
                ? "h-8 bg-[#087E8B] px-3 text-xs text-white hover:bg-[#087E8B]/90"
                : "h-8 border-[#E2E8F0] bg-white px-3 text-xs text-[#16324F]"
            }
          >
            <CheckSquare className="size-3.5" />
            <span>
              {multiSelectMode ? t("multiSelectOn") : t("multiSelectOff")}
            </span>
          </Button>

          {selectedTeeth.length > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onClearSelection}
              className="h-8 border-[#E2E8F0] bg-white px-2.5 text-xs text-[#64748B]"
            >
              <Eraser className="size-3.5" />
              <span>{t("clearSelection")}</span>
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-5 px-5">
        {/* Interactive Odontogram Grid */}
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div className="mx-auto min-w-[760px] space-y-4">
            {/* Upper Jaw (Maxillary) Header */}
            <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
              <span>{t("upperRightLabel")}</span>
              <span className="text-[#16324F]">{t("upperJawTitle")}</span>
              <span>{t("upperLeftLabel")}</span>
            </div>

            {/* Upper Teeth 1-8 | 9-16 */}
            <div className="grid grid-cols-[repeat(8,minmax(0,1fr))_12px_repeat(8,minmax(0,1fr))] items-end gap-1">
              {UPPER_RIGHT_TEETH.map(renderTooth)}
              <div
                className="mx-auto h-20 w-px bg-[#087E8B]/35"
                aria-hidden="true"
              />
              {UPPER_LEFT_TEETH.map(renderTooth)}
            </div>

            {/* Occlusal Midline Divider */}
            <div className="relative flex items-center justify-center py-1">
              <div className="w-full border-t border-dashed border-[#CBD5E1]" />
              <span className="absolute bg-[#F8FAFC] px-3 text-[10px] font-semibold tracking-widest text-[#087E8B] uppercase">
                {t("occlusalPlane")}
              </span>
            </div>

            {/* Lower Teeth 32-25 | 24-17 */}
            <div className="grid grid-cols-[repeat(8,minmax(0,1fr))_12px_repeat(8,minmax(0,1fr))] items-start gap-1">
              {LOWER_RIGHT_TEETH.map(renderTooth)}
              <div
                className="mx-auto h-20 w-px bg-[#087E8B]/35"
                aria-hidden="true"
              />
              {LOWER_LEFT_TEETH.map(renderTooth)}
            </div>

            {/* Lower Jaw (Mandibular) Footer */}
            <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
              <span>{t("lowerRightLabel")}</span>
              <span className="text-[#16324F]">{t("lowerJawTitle")}</span>
              <span>{t("lowerLeftLabel")}</span>
            </div>
          </div>
        </div>

        {/* Dental Condition Legend */}
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16324F]">
            <Layers className="size-3.5 text-[#087E8B]" />
            <span>{t("legendTitle")}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {ODONTOGRAM_CONDITIONS.map((cond) => (
              <div
                key={cond.id}
                className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5 text-[11px]"
              >
                <span
                  style={{
                    backgroundColor: cond.badgeBgHex,
                    color: cond.badgeTextHex,
                    borderColor: cond.strokeHex,
                  }}
                  className="inline-flex shrink-0 items-center justify-center rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold"
                >
                  {cond.code}
                </span>
                <span className="truncate font-medium text-[#16324F]">
                  {t(`conditions.${cond.id}`)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
