"use client"

import { useRef, type ReactNode } from "react"
import { cn } from "cn"

import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { revealText } from "@/lib/animations"
import { gsap, useGSAP } from "@/lib/gsap"

export interface SplitTextProps {
  children: ReactNode
  className?: string
  as?: "h1" | "h2" | "h3" | "p" | "div" | "span"
  delay?: number
  duration?: number
  stagger?: number
  immediate?: boolean
  start?: string
}

/**
 * Wraps a heading or short lead paragraph with GSAP SplitText masked line reveal.
 * Preserves semantic tags, avoids hydration mismatch, and respects prefers-reduced-motion.
 */
export function SplitTextReveal({
  children,
  className,
  as: Tag = "div",
  delay = 0,
  duration = scaledDuration(MOTION_CONFIG.durations.heroSplit),
  stagger = MOTION_CONFIG.staggers.heroLines,
  immediate = false,
  start = MOTION_CONFIG.scrollTrigger.start,
}: SplitTextProps) {
  const textRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = textRef.current
      if (!el) return

      let cancelled = false
      let cleanupSplit: (() => void) | undefined

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        const isMobile = window.matchMedia("(max-width: 767px)").matches

        const runSplit = () => {
          if (cancelled || !textRef.current) return
          const { split, tween } = revealText(textRef.current, {
            type: isMobile ? "lines" : "lines,words",
            mask: "lines",
            delay,
            duration: isMobile ? Math.min(duration, 0.6) : duration,
            stagger: isMobile ? Math.min(stagger, 0.06) : stagger,
            trigger: textRef.current,
            start,
            immediate,
          })
          cleanupSplit = () => {
            tween.kill()
            split.revert()
          }
        }

        if (document.fonts && document.fonts.status !== "loaded") {
          void document.fonts.ready.then(runSplit)
        } else {
          runSplit()
        }

        return () => {
          cancelled = true
          cleanupSplit?.()
        }
      })
    },
    { scope: textRef, dependencies: [delay, duration, stagger, immediate, start] }
  )

  return (
    <Tag ref={textRef as never} className={cn(className)}>
      {children}
    </Tag>
  )
}
