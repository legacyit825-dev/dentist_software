"use client"

import { useRef, type ReactNode } from "react"
import { cn } from "cn"

import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { staggerIn } from "@/lib/animations"
import { gsap, useGSAP } from "@/lib/gsap"

export interface StaggerGroupProps {
  children: ReactNode
  className?: string
  /** CSS selector scoped to this container. Defaults to direct children */
  itemSelector?: string
  stagger?: number
  delay?: number
  duration?: number
  y?: number
  immediate?: boolean
  useBatch?: boolean
  start?: string
}

export function StaggerGroup({
  children,
  className,
  itemSelector = ":scope > *",
  stagger = MOTION_CONFIG.staggers.normal,
  delay = 0,
  duration = scaledDuration(MOTION_CONFIG.durations.normal),
  y = MOTION_CONFIG.distances.revealY,
  immediate = false,
  useBatch = true,
  start = MOTION_CONFIG.scrollTrigger.start,
}: StaggerGroupProps) {
  const groupRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const container = groupRef.current
      if (!container) return

      const items = Array.from(container.querySelectorAll<HTMLElement>(itemSelector))
      if (items.length === 0) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        const isMobile = window.matchMedia("(max-width: 767px)").matches
        staggerIn(items, {
          y: isMobile ? Math.min(y, 12) : y,
          delay,
          duration: isMobile ? Math.min(duration, 0.5) : duration,
          stagger: isMobile ? Math.min(stagger, 0.05) : stagger,
          trigger: container,
          start,
          immediate,
          useBatch,
        })
      })
    },
    { scope: groupRef, dependencies: [itemSelector, stagger, delay, duration, y, immediate, useBatch, start] }
  )

  return (
    <div ref={groupRef} className={cn(className)}>
      {children}
    </div>
  )
}
