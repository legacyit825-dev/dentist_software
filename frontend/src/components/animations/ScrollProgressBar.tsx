"use client"

import { useRef } from "react"

import { MOTION_CONFIG } from "@/config/motion"
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap"

/**
 * Thin top scroll progress indicator synced cleanly with ScrollTrigger.
 * Hidden automatically when prefers-reduced-motion is enabled.
 */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const bar = barRef.current
      if (!bar) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        gsap.set(bar, { scaleX: 0, transformOrigin: "left center", opacity: 1 })
        const tween = gsap.to(bar, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: document.documentElement,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.15,
          },
        })

        ScrollTrigger.refresh()

        return () => {
          tween.scrollTrigger?.kill()
          tween.kill()
        }
      })
    },
    { scope: barRef }
  )

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left scale-x-0 bg-[#087E8B]"
      />
    </div>
  )
}
