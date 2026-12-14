"use client"

import { useRef, type ReactNode } from "react"
import { cn } from "cn"

import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { fadeUp } from "@/lib/animations"
import { gsap, useGSAP } from "@/lib/gsap"

type RevealDirection = "up" | "down" | "left" | "right" | "none"

export interface RevealProps {
  children: ReactNode
  className?: string
  direction?: RevealDirection
  distance?: number
  delay?: number
  duration?: number
  /** Set true for above-the-fold hero content so it reveals immediately on mount */
  immediate?: boolean
  start?: string
}

export function Reveal({
  children,
  className,
  direction = "up",
  distance = MOTION_CONFIG.distances.revealY,
  delay = 0,
  duration = scaledDuration(MOTION_CONFIG.durations.normal),
  immediate = false,
  start = MOTION_CONFIG.scrollTrigger.start,
}: RevealProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = containerRef.current
      if (!el) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        const isMobile = window.matchMedia("(max-width: 767px)").matches
        const effectiveDist = isMobile ? Math.min(distance, 12) : distance

        const offsets: Record<RevealDirection, { x: number; y: number }> = {
          up: { x: 0, y: effectiveDist },
          down: { x: 0, y: -effectiveDist },
          left: { x: effectiveDist, y: 0 },
          right: { x: -effectiveDist, y: 0 },
          none: { x: 0, y: 0 },
        }

        fadeUp(el, {
          ...offsets[direction],
          delay,
          duration: isMobile ? Math.min(duration, 0.55) : duration,
          trigger: el,
          start,
          immediate,
        })
      })
    },
    { scope: containerRef, dependencies: [direction, distance, delay, duration, immediate, start] }
  )

  return (
    <div ref={containerRef} className={cn(className)}>
      {children}
    </div>
  )
}
