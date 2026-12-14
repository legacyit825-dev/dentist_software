"use client"

import { useRef, type ReactNode } from "react"
import { cn } from "cn"

import { MOTION_CONFIG } from "@/config/motion"
import { gsap, useGSAP } from "@/lib/gsap"

export interface MagneticProps {
  children: ReactNode
  className?: string
  strength?: number
}

/**
 * Subtle magnetic cursor pull on desktop hover-capable pointers.
 * Disabled cleanly on touch/mobile viewports and under prefers-reduced-motion.
 */
export function Magnetic({
  children,
  className,
  strength = MOTION_CONFIG.distances.magneticStrength,
}: MagneticProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = wrapperRef.current
      if (!el) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.desktopHover, () => {
        const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" })
        const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" })

        const handleMove = (event: MouseEvent) => {
          const rect = el.getBoundingClientRect()
          const relX = event.clientX - (rect.left + rect.width / 2)
          const relY = event.clientY - (rect.top + rect.height / 2)
          xTo(relX * strength)
          yTo(relY * strength)
        }

        const handleLeave = () => {
          xTo(0)
          yTo(0)
        }

        el.addEventListener("mousemove", handleMove)
        el.addEventListener("mouseleave", handleLeave)

        return () => {
          el.removeEventListener("mousemove", handleMove)
          el.removeEventListener("mouseleave", handleLeave)
          gsap.set(el, { clearProps: "transform" })
        }
      })
    },
    { scope: wrapperRef, dependencies: [strength] }
  )

  return (
    <div ref={wrapperRef} className={cn("inline-flex will-change-transform", className)}>
      {children}
    </div>
  )
}
