"use client"

import { useEffect, type ReactNode } from "react"
import Lenis from "lenis"

import { MOTION_CONFIG } from "@/config/motion"
import { gsap, ScrollTrigger } from "@/lib/gsap"

declare global {
  interface Window {
    __lenis?: Lenis
  }
}

export default function SmoothScrollProvider({
  children,
}: {
  children?: ReactNode
}) {
  useEffect(() => {
    const reducedQuery = window.matchMedia(MOTION_CONFIG.media.reducedMotion)
    if (reducedQuery.matches) {
      return
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
      prevent: (node) =>
        Boolean(node.closest('[data-slot="dialog-content"], [data-slot="dialog-overlay"]')),
    })

    window.__lenis = lenis

    const handleLenisScroll = () => {
      ScrollTrigger.update()
    }
    lenis.on("scroll", handleLenisScroll)

    const updateTick = (time: number) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(updateTick)
    gsap.ticker.lagSmoothing(0)

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        lenis.stop()
      } else {
        lenis.start()
      }
    }
    reducedQuery.addEventListener("change", handleMotionChange)

    return () => {
      reducedQuery.removeEventListener("change", handleMotionChange)
      lenis.off("scroll", handleLenisScroll)
      gsap.ticker.remove(updateTick)
      lenis.destroy()
      if (window.__lenis === lenis) {
        delete window.__lenis
      }
    }
  }, [])

  return <>{children}</>
}
