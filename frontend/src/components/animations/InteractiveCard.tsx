"use client"

import { useRef, type ReactNode } from "react"
import { cn } from "cn"

import { MOTION_CONFIG } from "@/config/motion"
import { gsap, useGSAP } from "@/lib/gsap"

export interface InteractiveCardProps {
  children: ReactNode
  className?: string
  tilt?: boolean
  lift?: boolean
  maxTilt?: number
}

/**
 * Calm healthcare surface card enhancement:
 * - Soft hover lift (-4px) and optional subtle 3D micro-tilt on desktop hover pointers
 * - Gentle icon lift for `[data-card-icon]` child if present
 * - Completely disabled on mobile/touch viewports and under prefers-reduced-motion
 */
export function InteractiveCard({
  children,
  className,
  tilt = true,
  lift = true,
  maxTilt = MOTION_CONFIG.distances.tiltMaxDeg,
}: InteractiveCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const card = cardRef.current
      if (!card) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.desktopHover, () => {
        const iconEl = card.querySelector<HTMLElement>("[data-card-icon]")
        const rotateXTo = tilt
          ? gsap.quickTo(card, "rotationX", { duration: 0.45, ease: "power3.out" })
          : null
        const rotateYTo = tilt
          ? gsap.quickTo(card, "rotationY", { duration: 0.45, ease: "power3.out" })
          : null
        const yTo = lift ? gsap.quickTo(card, "y", { duration: 0.35, ease: "power3.out" }) : null

        const handleEnter = () => {
          yTo?.(MOTION_CONFIG.distances.hoverLiftY)
          if (iconEl) {
            gsap.to(iconEl, {
              y: -2,
              scale: 1.06,
              duration: 0.3,
              ease: "power3.out",
              overwrite: "auto",
            })
          }
        }

        const handleMove = (event: MouseEvent) => {
          if (!tilt) return
          const rect = card.getBoundingClientRect()
          const px = (event.clientX - rect.left) / rect.width - 0.5
          const py = (event.clientY - rect.top) / rect.height - 0.5
          rotateXTo?.(-py * maxTilt * 2)
          rotateYTo?.(px * maxTilt * 2)
        }

        const handleLeave = () => {
          yTo?.(0)
          rotateXTo?.(0)
          rotateYTo?.(0)
          if (iconEl) {
            gsap.to(iconEl, {
              y: 0,
              scale: 1,
              duration: 0.35,
              ease: "power3.out",
              overwrite: "auto",
            })
          }
        }

        if (tilt) {
          gsap.set(card, { transformPerspective: 900 })
        }

        card.addEventListener("mouseenter", handleEnter)
        card.addEventListener("mousemove", handleMove)
        card.addEventListener("mouseleave", handleLeave)

        return () => {
          card.removeEventListener("mouseenter", handleEnter)
          card.removeEventListener("mousemove", handleMove)
          card.removeEventListener("mouseleave", handleLeave)
          gsap.set(card, { clearProps: "transform" })
          if (iconEl) gsap.set(iconEl, { clearProps: "transform" })
        }
      })
    },
    { scope: cardRef, dependencies: [tilt, lift, maxTilt] }
  )

  return (
    <div ref={cardRef} className={cn("h-full will-change-transform", className)}>
      {children}
    </div>
  )
}
