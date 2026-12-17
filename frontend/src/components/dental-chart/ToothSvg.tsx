"use client"

import { cn } from "cn"

import {
  CONDITION_META_MAP,
  type OdontogramConditionId,
  type ToothArch,
  type ToothMorphology,
} from "@/components/dental-chart/odontogramData"

interface ToothSvgProps {
  toothNumber: number
  arch: ToothArch
  morphology: ToothMorphology
  conditionId: OdontogramConditionId
  selected: boolean
  hasPendingTreatment: boolean
  treatmentCount: number
  title: string
  onClick: () => void
}

function getMorphologyPaths(morphology: ToothMorphology): {
  rootPath: string
  crownPath: string
  occlusalMark: string
} {
  switch (morphology) {
    case "molar":
      return {
        // Multi-cusp broad crown + bifurcated roots (upper orientation: root top, crown bottom)
        rootPath:
          "M13 30 L10 8 C10 5 15 4 17 8 L20 22 L23 8 C25 4 30 5 30 8 L27 30 Z",
        crownPath:
          "M9 28 C8 28 7 32 8 39 C9 46 13 51 17 50 C19 49 21 49 23 50 C27 51 31 46 32 39 C33 32 32 28 31 28 Z",
        occlusalMark: "M14 38 Q20 35 26 38 M20 33 L20 44",
      }
    case "premolar":
      return {
        rootPath: "M15 30 L16 8 C17 4 23 4 24 8 L25 30 Z",
        crownPath:
          "M11 28 C10 29 10 34 11 41 C12 47 16 50 20 50 C24 50 28 47 29 41 C30 34 30 29 29 28 Z",
        occlusalMark: "M15 38 L25 38",
      }
    case "canine":
      return {
        rootPath: "M15 30 L18 5 C19 2 21 2 22 5 L25 30 Z",
        crownPath:
          "M12 28 C11 31 11 38 14 45 L20 51 L26 45 C29 38 29 31 28 28 Z",
        occlusalMark: "M20 34 L20 44",
      }
    case "incisor":
      return {
        rootPath: "M16 30 L18 7 C19 4 21 4 22 7 L24 30 Z",
        crownPath:
          "M12 28 C11 32 12 41 13 48 C15 50 25 50 27 48 C28 41 29 32 28 28 Z",
        occlusalMark: "M15 44 L25 44",
      }
  }
}

export function ToothSvg({
  toothNumber,
  arch,
  morphology,
  conditionId,
  selected,
  hasPendingTreatment,
  treatmentCount,
  title,
  onClick,
}: ToothSvgProps) {
  const meta =
    CONDITION_META_MAP.get(conditionId) ??
    CONDITION_META_MAP.get("healthy")!
  const { rootPath, crownPath, occlusalMark } = getMorphologyPaths(morphology)
  const isLower = arch === "lower"
  const isMissing = conditionId === "missing"
  const isExtracted = conditionId === "extracted"
  const isImplant = conditionId === "implant"
  const isRootCanal = conditionId === "root_canal"
  const isCavity = conditionId === "cavity"
  const isFilled = conditionId === "filled"
  const isFractured = conditionId === "fractured"
  const isCrowned = conditionId === "crowned"
  const isBridge = conditionId === "bridge"
  const isImpacted = conditionId === "impacted"

  const patternId = `hatch-${toothNumber}-${conditionId}`

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={title}
      title={title}
      className={cn(
        "group relative flex flex-col items-center rounded-xl border px-1 py-1.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087E8B]",
        selected
          ? "border-[#087E8B] bg-[#DFF5F5]/80 ring-2 ring-[#087E8B]/30 shadow-xs"
          : "border-[#E2E8F0] bg-white hover:border-[#087E8B]/60 hover:bg-[#F8FAFC]"
      )}
    >
      {/* Top Tooth Number (Upper Jaw) */}
      {!isLower ? (
        <span
          className={cn(
            "mb-0.5 font-mono text-[11px] font-semibold",
            selected ? "text-[#087E8B]" : "text-[#16324F]"
          )}
        >
          {toothNumber}
        </span>
      ) : null}

      {/* Condition Code Badge */}
      <span
        style={{
          backgroundColor: meta.badgeBgHex,
          color: meta.badgeTextHex,
        }}
        className="mb-1 inline-flex items-center gap-0.5 rounded px-1 py-0.2 font-mono text-[9px] font-bold tracking-tight"
      >
        {meta.code}
      </span>

      {/* Anatomical SVG */}
      <div className="relative flex items-center justify-center">
        <svg
          viewBox="0 0 40 56"
          className={cn(
            "h-12 w-9 transition-transform duration-150 sm:h-14 sm:w-10",
            selected ? "scale-105" : "group-hover:scale-105",
            isImpacted && "rotate-12"
          )}
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={patternId}
              width="4"
              height="4"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="4"
                stroke={meta.strokeHex}
                strokeWidth="1.2"
                strokeOpacity="0.45"
              />
            </pattern>
          </defs>

          <g transform={isLower ? "translate(0, 56) scale(1, -1)" : undefined}>
            {/* Root / Implant Fixture */}
            {isImplant ? (
              <g>
                <path
                  d="M15 30 L17 9 L23 9 L25 30 Z"
                  fill="#E0E7FF"
                  stroke="#16324F"
                  strokeWidth="1.3"
                />
                <line x1="16" y1="14" x2="24" y2="14" stroke="#16324F" strokeWidth="1.1" />
                <line x1="16" y1="19" x2="24" y2="19" stroke="#16324F" strokeWidth="1.1" />
                <line x1="15.5" y1="24" x2="24.5" y2="24" stroke="#16324F" strokeWidth="1.1" />
              </g>
            ) : (
              <path
                d={rootPath}
                fill={isMissing || isExtracted ? "none" : "#F8FAFC"}
                stroke={meta.strokeHex}
                strokeWidth="1.3"
                strokeDasharray={isMissing ? "2.5 2" : undefined}
              />
            )}

            {/* Root Canal Obturation Line */}
            {isRootCanal ? (
              <path
                d="M20 9 L20 34"
                stroke="#9D174D"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            ) : null}

            {/* Bridge Connector Bar */}
            {isBridge ? (
              <rect
                x="1"
                y="34"
                width="38"
                height="4"
                rx="1.5"
                fill="#0369A1"
                fillOpacity="0.35"
              />
            ) : null}

            {/* Crown Silhouette */}
            <path
              d={crownPath}
              fill={isMissing ? "none" : meta.fillHex}
              stroke={meta.strokeHex}
              strokeWidth={selected ? "1.8" : "1.4"}
              strokeDasharray={isMissing || isImpacted ? "3 2" : undefined}
            />

            {/* Crown Hatch Pattern for Crowned teeth */}
            {isCrowned ? (
              <path
                d={crownPath}
                fill={`url(#${patternId})`}
                stroke="#B45309"
                strokeWidth="1.5"
              />
            ) : null}

            {/* Occlusal Ridge Detail */}
            {!isMissing && !isExtracted ? (
              <path
                d={occlusalMark}
                fill="none"
                stroke={meta.strokeHex}
                strokeOpacity="0.55"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            ) : null}

            {/* Caries Lesion Spot */}
            {isCavity ? (
              <circle
                cx="20"
                cy="38"
                r="4.5"
                fill="#DC2626"
                stroke="#7F1D1D"
                strokeWidth="1"
              />
            ) : null}

            {/* Filling Restoration Patch */}
            {isFilled ? (
              <rect
                x="15"
                y="33"
                width="10"
                height="8"
                rx="2.5"
                fill="#087E8B"
                fillOpacity="0.75"
              />
            ) : null}

            {/* Fractured Zigzag Crack */}
            {isFractured ? (
              <polyline
                points="14,30 21,36 16,41 24,48"
                fill="none"
                stroke="#C2410C"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}

            {/* Extracted Cross Overlay */}
            {isExtracted ? (
              <g stroke="#475569" strokeWidth="2.2" strokeLinecap="round">
                <line x1="11" y1="29" x2="29" y2="48" />
                <line x1="29" y1="29" x2="11" y2="48" />
              </g>
            ) : null}
          </g>
        </svg>

        {/* Active / Pending Treatment Counter Dot */}
        {treatmentCount > 0 ? (
          <span
            className={cn(
              "absolute -top-0.5 -right-1 inline-flex size-4 items-center justify-center rounded-full text-[9px] font-bold text-white shadow-2xs",
              hasPendingTreatment ? "bg-[#087E8B]" : "bg-[#16324F]"
            )}
          >
            {treatmentCount}
          </span>
        ) : null}
      </div>

      {/* Bottom Tooth Number (Lower Jaw) */}
      {isLower ? (
        <span
          className={cn(
            "mt-0.5 font-mono text-[11px] font-semibold",
            selected ? "text-[#087E8B]" : "text-[#16324F]"
          )}
        >
          {toothNumber}
        </span>
      ) : null}
    </button>
  )
}
