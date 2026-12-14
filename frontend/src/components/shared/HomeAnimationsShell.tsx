"use client"

import type { ReactNode } from "react"

import { ScrollProgressBar } from "@/components/animations/ScrollProgressBar"

/**
 * Wraps public marketing pages with the top ScrollTrigger progress indicator
 * while allowing child sections to run their own scoped useGSAP timelines.
 */
export function HomeAnimationsShell({ children }: { children: ReactNode }) {
  return (
    <>
      <ScrollProgressBar />
      <div>{children}</div>
    </>
  )
}
