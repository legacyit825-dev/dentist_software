"use client"

import gsap from "gsap"
import { useGSAP } from "@gsap/react"
import { ScrollToPlugin } from "gsap/ScrollToPlugin"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"

let registered = false

export function ensureGsapPlugins(): void {
  if (registered || typeof window === "undefined") {
    return
  }
  gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, ScrollToPlugin)
  gsap.defaults({
    ease: "power3.out",
    duration: 0.65,
  })
  ScrollTrigger.config({
    ignoreMobileResize: true,
  })
  registered = true
}

ensureGsapPlugins()

export { gsap, useGSAP, ScrollTrigger, SplitText, ScrollToPlugin }
