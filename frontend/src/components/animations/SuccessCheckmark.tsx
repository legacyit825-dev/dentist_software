"use client"

import { useRef } from "react"
import { CheckCircle2 } from "lucide-react"
import { cn } from "cn"

import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { gsap, useGSAP } from "@/lib/gsap"

export function SuccessCheckmark({ className }: { className?: string }) {
  const iconRef = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const el = iconRef.current
      if (!el) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        gsap.fromTo(
          el,
          { scale: 0.65, opacity: 0, rotate: -10 },
          {
            scale: 1,
            opacity: 1,
            rotate: 0,
            duration: scaledDuration(0.45),
            ease: MOTION_CONFIG.eases.subtleSpring,
            clearProps: "transform",
          }
        )
      })
    },
    { scope: iconRef }
  )

  return (
    <span ref={iconRef} className={cn("inline-flex shrink-0", className)}>
      <CheckCircle2 className="size-5 text-[#087E8B]" />
    </span>
  )
}
