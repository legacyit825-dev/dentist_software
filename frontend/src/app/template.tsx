"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { usePathname } from "next/navigation"

import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { refreshScrollTriggersSafe } from "@/lib/animations"
import { gsap, useGSAP } from "@/lib/gsap"

export default function Template({ children }: { children: ReactNode }) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  useGSAP(
    () => {
      const el = wrapperRef.current
      if (!el) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        gsap.fromTo(
          el,
          { opacity: 0, y: MOTION_CONFIG.distances.routeY },
          {
            opacity: 1,
            y: 0,
            duration: scaledDuration(MOTION_CONFIG.durations.routeEnter),
            ease: MOTION_CONFIG.eases.out,
            clearProps: "opacity,transform",
            onComplete: () => {
              refreshScrollTriggersSafe()
            },
          }
        )
      })
    },
    { scope: wrapperRef, dependencies: [pathname] }
  )

  useEffect(() => {
    const handleLoad = () => refreshScrollTriggersSafe()
    if (document.fonts) {
      void document.fonts.ready.then(handleLoad)
    }
    window.addEventListener("load", handleLoad)
    const timer = window.setTimeout(handleLoad, 250)

    return () => {
      window.removeEventListener("load", handleLoad)
      window.clearTimeout(timer)
    }
  }, [pathname])

  return (
    <div ref={wrapperRef} className="min-h-screen">
      {children}
    </div>
  )
}
