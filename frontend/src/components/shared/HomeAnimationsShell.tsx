"use client"

import { useRef, type ReactNode } from "react"

import { useHomepageAnimations } from "@/hooks/useHomepageAnimations"

export function HomeAnimationsShell({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null)
  useHomepageAnimations(containerRef)

  return (
    <div ref={containerRef} className="min-h-screen bg-[#F8FAFC] text-[#16324F]">
      {children}
    </div>
  )
}
