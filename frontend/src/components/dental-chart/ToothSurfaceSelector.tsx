"use client"

import { useTranslations } from "next-intl"
import { cn } from "cn"

import {
  SURFACE_SHORT_CODES,
  TOOTH_SURFACES,
  type ToothArch,
  type ToothSide,
  type ToothSurfaceId,
} from "@/components/dental-chart/odontogramData"

interface ToothSurfaceSelectorProps {
  selectedSurfaces: ToothSurfaceId[]
  arch?: ToothArch
  side?: ToothSide
  onChange: (next: ToothSurfaceId[]) => void
  disabled?: boolean
}

export function ToothSurfaceSelector({
  selectedSurfaces,
  arch = "upper",
  side = "right",
  onChange,
  disabled = false,
}: ToothSurfaceSelectorProps) {
  const t = useTranslations("DashboardPages.odontogram.surfaces")

  function toggleSurface(surface: ToothSurfaceId) {
    if (disabled) return
    if (selectedSurfaces.includes(surface)) {
      onChange(selectedSurfaces.filter((s) => s !== surface))
    } else {
      onChange([...selectedSurfaces, surface])
    }
  }

  const isSelected = (s: ToothSurfaceId) => selectedSurfaces.includes(s)

  // Anatomical diagram orientation:
  // Upper arch: Buccal top, Lingual bottom. Lower arch: Lingual top, Buccal bottom.
  // Patient right side: Distal left, Mesial right (toward midline). Left side: Mesial left, Distal right.
  const topSurface: ToothSurfaceId = arch === "upper" ? "buccal" : "lingual"
  const bottomSurface: ToothSurfaceId = arch === "upper" ? "lingual" : "buccal"
  const leftSurface: ToothSurfaceId = side === "right" ? "distal" : "mesial"
  const rightSurface: ToothSurfaceId = side === "right" ? "mesial" : "distal"

  return (
    <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
      <div className="flex flex-wrap items-center gap-4">
        {/* Interactive 5-Zone Dental Surface Diagram */}
        <svg
          viewBox="0 0 100 100"
          className="size-24 shrink-0 select-none"
          role="group"
          aria-label={t("diagramAria")}
        >
          {/* Top (Buccal / Lingual) */}
          <polygon
            points="10,10 90,10 68,32 32,32"
            onClick={() => toggleSurface(topSurface)}
            className="cursor-pointer transition-colors"
            fill={isSelected(topSurface) ? "#087E8B" : "#FFFFFF"}
            stroke="#16324F"
            strokeWidth="1.5"
          />
          <text
            x="50"
            y="24"
            textAnchor="middle"
            className="pointer-events-none text-[10px] font-bold"
            fill={isSelected(topSurface) ? "#FFFFFF" : "#16324F"}
          >
            {SURFACE_SHORT_CODES[topSurface]}
          </text>

          {/* Right (Mesial / Distal) */}
          <polygon
            points="90,10 90,90 68,68 68,32"
            onClick={() => toggleSurface(rightSurface)}
            className="cursor-pointer transition-colors"
            fill={isSelected(rightSurface) ? "#087E8B" : "#FFFFFF"}
            stroke="#16324F"
            strokeWidth="1.5"
          />
          <text
            x="79"
            y="53"
            textAnchor="middle"
            className="pointer-events-none text-[10px] font-bold"
            fill={isSelected(rightSurface) ? "#FFFFFF" : "#16324F"}
          >
            {SURFACE_SHORT_CODES[rightSurface]}
          </text>

          {/* Bottom (Lingual / Buccal) */}
          <polygon
            points="90,90 10,90 32,68 68,68"
            onClick={() => toggleSurface(bottomSurface)}
            className="cursor-pointer transition-colors"
            fill={isSelected(bottomSurface) ? "#087E8B" : "#FFFFFF"}
            stroke="#16324F"
            strokeWidth="1.5"
          />
          <text
            x="50"
            y="83"
            textAnchor="middle"
            className="pointer-events-none text-[10px] font-bold"
            fill={isSelected(bottomSurface) ? "#FFFFFF" : "#16324F"}
          >
            {SURFACE_SHORT_CODES[bottomSurface]}
          </text>

          {/* Left (Distal / Mesial) */}
          <polygon
            points="10,90 10,10 32,32 32,68"
            onClick={() => toggleSurface(leftSurface)}
            className="cursor-pointer transition-colors"
            fill={isSelected(leftSurface) ? "#087E8B" : "#FFFFFF"}
            stroke="#16324F"
            strokeWidth="1.5"
          />
          <text
            x="21"
            y="53"
            textAnchor="middle"
            className="pointer-events-none text-[10px] font-bold"
            fill={isSelected(leftSurface) ? "#FFFFFF" : "#16324F"}
          >
            {SURFACE_SHORT_CODES[leftSurface]}
          </text>

          {/* Center (Occlusal / Incisal) */}
          <rect
            x="32"
            y="32"
            width="36"
            height="36"
            onClick={() => toggleSurface("occlusal")}
            className="cursor-pointer transition-colors"
            fill={isSelected("occlusal") ? "#087E8B" : "#FFFFFF"}
            stroke="#16324F"
            strokeWidth="1.5"
          />
          <text
            x="50"
            y="54"
            textAnchor="middle"
            className="pointer-events-none text-[11px] font-bold"
            fill={isSelected("occlusal") ? "#FFFFFF" : "#16324F"}
          >
            O
          </text>
        </svg>

        {/* Accessible Surface Pills */}
        <div className="flex flex-1 flex-wrap gap-1.5">
          {TOOTH_SURFACES.map((surface) => {
            const active = isSelected(surface)
            return (
              <button
                key={surface}
                type="button"
                disabled={disabled}
                onClick={() => toggleSurface(surface)}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-[#087E8B] bg-[#087E8B] text-white"
                    : "border-[#E2E8F0] bg-white text-[#16324F] hover:border-[#087E8B]/50 hover:bg-[#DFF5F5]/50"
                )}
              >
                <span className="font-mono text-[10px] font-bold">
                  {SURFACE_SHORT_CODES[surface]}
                </span>
                <span>{t(surface)}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
