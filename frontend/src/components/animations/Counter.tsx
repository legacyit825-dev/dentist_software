"use client"

import { useRef } from "react"
import { cn } from "cn"

import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { counter } from "@/lib/animations"
import { gsap, useGSAP } from "@/lib/gsap"

export interface CounterProps {
  value: number
  from?: number
  prefix?: string
  suffix?: string
  decimals?: number
  duration?: number
  delay?: number
  localeFormat?: boolean
  immediate?: boolean
  className?: string
}

/**
 * Animated number counter that smoothly updates when value changes or enters viewport.
 * Renders the target value server-side so content is readable before JS hydration.
 */
export function Counter({
  value,
  from = 0,
  prefix = "",
  suffix = "",
  decimals = 0,
  duration = scaledDuration(MOTION_CONFIG.durations.counter),
  delay = 0,
  localeFormat = true,
  immediate = false,
  className,
}: CounterProps) {
  const spanRef = useRef<HTMLSpanElement>(null)
  const prevValueRef = useRef<number | null>(null)

  const initialText = `${prefix}${
    localeFormat
      ? value.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : value.toFixed(decimals)
  }${suffix}`

  useGSAP(
    () => {
      const el = spanRef.current
      if (!el) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        const startVal = prevValueRef.current !== null ? prevValueRef.current : from
        const isUpdate = prevValueRef.current !== null
        prevValueRef.current = value

        counter(el, {
          from: startVal,
          to: value,
          decimals,
          duration: isUpdate ? scaledDuration(0.45) : duration,
          delay: isUpdate ? 0 : delay,
          prefix,
          suffix,
          localeFormat,
          trigger: el,
          immediate: immediate || isUpdate,
        })
      })

      mm.add(MOTION_CONFIG.media.reducedMotion, () => {
        prevValueRef.current = value
        el.textContent = initialText
      })
    },
    { scope: spanRef, dependencies: [value, prefix, suffix, decimals, localeFormat] }
  )

  return (
    <span ref={spanRef} className={cn("tabular-nums", className)}>
      {initialText}
    </span>
  )
}
