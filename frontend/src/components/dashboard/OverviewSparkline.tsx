"use client"

import { useId, useMemo, useRef } from "react"

import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { gsap, useGSAP } from "@/lib/gsap"

export interface OverviewSparklineProps {
  data: number[]
  label: string
  className?: string
  height?: number
}

/**
 * Builds a 7-point chronological series from real ISO date strings.
 * Shows actual cumulative growth across the record span (or rising to today's count),
 * and renders a flat zero-line when no records exist yet.
 */
export function buildTimelineSeries(
  dates: Array<string | null | undefined>,
  fallbackTotal: number,
  points = 7
): number[] {
  if (fallbackTotal <= 0) {
    return Array.from({ length: points }, () => 0)
  }

  const timestamps = dates
    .map((value) => (value ? Date.parse(value) : Number.NaN))
    .filter((ms) => Number.isFinite(ms))
    .sort((a, b) => a - b)

  if (timestamps.length === 0) {
    return Array.from({ length: points }, (_, idx) =>
      Math.round(((idx + 1) / points) * fallbackTotal)
    )
  }

  const now = Date.now()
  const earliest = timestamps[0]
  const spanMs = Math.max(now - earliest, 6 * 24 * 60 * 60 * 1000)
  const start = now - spanMs
  const step = spanMs / (points - 1)

  return Array.from({ length: points }, (_, idx) => {
    const cutoff = start + step * idx + 1000
    let count = 0
    for (const ts of timestamps) {
      if (ts <= cutoff) count += 1
    }
    if (idx === points - 1) {
      return Math.max(count, fallbackTotal)
    }
    return count
  })
}

interface Point {
  x: number
  y: number
}

function buildSmoothPath(pts: Point[]): string {
  if (pts.length === 0) return ""
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`

  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]
    const p1 = pts[i + 1]
    const cx = ((p0.x + p1.x) / 2).toFixed(2)
    d += ` C ${cx} ${p0.y.toFixed(2)}, ${cx} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`
  }
  return d
}

export function OverviewSparkline({
  data,
  label,
  className,
  height = 52,
}: OverviewSparklineProps) {
  const gradientId = useId().replace(/:/g, "")
  const svgRef = useRef<SVGSVGElement>(null)
  const lineRef = useRef<SVGPathElement>(null)
  const areaRef = useRef<SVGPathElement>(null)

  const width = 220

  const { linePath, areaPath, lastPoint, hasValues } = useMemo(() => {
    const safe = data.length >= 2 ? data : [0, ...(data.length ? data : [0])]
    const maxVal = Math.max(...safe)
    const minVal = Math.min(...safe)
    const range = maxVal - minVal
    const padTop = 8
    const padBottom = 6
    const usableHeight = Math.max(height - padTop - padBottom, 10)

    const coords: Point[] = safe.map((val, idx) => {
      const x = (idx / (safe.length - 1)) * width
      const normalized =
        range === 0 ? (maxVal === 0 ? 0 : 0.65) : (val - minVal) / range
      const y = height - padBottom - normalized * usableHeight
      return { x, y }
    })

    const line = buildSmoothPath(coords)
    const area = `${line} L ${width} ${height} L 0 ${height} Z`
    return {
      linePath: line,
      areaPath: area,
      lastPoint: coords[coords.length - 1],
      hasValues: maxVal > 0,
    }
  }, [data, height])

  useGSAP(
    () => {
      const line = lineRef.current
      const area = areaRef.current
      if (!line || !area) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        const length = line.getTotalLength()
        gsap.set(line, {
          strokeDasharray: length,
          strokeDashoffset: length,
        })
        gsap.set(area, { opacity: 0 })

        gsap.to(line, {
          strokeDashoffset: 0,
          duration: scaledDuration(0.85),
          ease: MOTION_CONFIG.eases.out,
          clearProps: "strokeDasharray,strokeDashoffset",
        })
        gsap.to(area, {
          opacity: 1,
          duration: scaledDuration(0.7),
          delay: 0.15,
          ease: MOTION_CONFIG.eases.out,
        })
      })
    },
    { scope: svgRef, dependencies: [linePath] }
  )

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className={className ?? "block h-13 w-full"}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            style={{ stopColor: "var(--brand-primary, #087e8b)", stopOpacity: 0.24 }}
          />
          <stop
            offset="100%"
            style={{ stopColor: "var(--brand-primary, #087e8b)", stopOpacity: 0.01 }}
          />
        </linearGradient>
      </defs>

      <path
        ref={areaRef}
        d={areaPath}
        fill={`url(#${gradientId})`}
      />

      <path
        ref={lineRef}
        d={linePath}
        fill="none"
        style={{ stroke: "var(--brand-primary-text, #087e8b)" }}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {hasValues && lastPoint ? (
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r={3}
          style={{
            fill: "var(--brand-primary-text, #087e8b)",
            stroke: "var(--brand-card, #ffffff)",
          }}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </svg>
  )
}
