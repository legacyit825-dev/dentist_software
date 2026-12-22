"use client"

import dynamic from "next/dynamic"
import type { ReactNode } from "react"

const SmoothScrollProvider = dynamic(
  () => import("@/components/animations/SmoothScrollProvider"),
  { ssr: false }
)

export function LenisClientWrapper({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothScrollProvider />
      {children}
    </>
  )
}
