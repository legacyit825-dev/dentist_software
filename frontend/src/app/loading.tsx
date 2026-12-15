"use client"

import { useRef } from "react"
import { useTranslations } from "next-intl"

import { MOTION_CONFIG } from "@/config/motion"
import { gsap, useGSAP } from "@/lib/gsap"

export default function Loading() {
  const t = useTranslations("System")
  const rootRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = rootRef.current
      if (!root) return

      const bars = root.querySelectorAll<HTMLElement>("[data-skeleton-bar]")
      if (bars.length === 0) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        gsap.fromTo(
          bars,
          { opacity: 0.45 },
          {
            opacity: 1,
            duration: 0.85,
            stagger: { each: 0.08, from: "start" },
            repeat: -1,
            yoyo: true,
            ease: "power2.inOut",
          }
        )
      })
    },
    { scope: rootRef }
  )

  return (
    <div
      ref={rootRef}
      role="status"
      aria-label={t("loading")}
      className="min-h-screen bg-[#F8FAFC] px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1280px] space-y-6">
        <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div data-skeleton-bar className="size-9 rounded-lg bg-[#DFF5F5]" />
            <div data-skeleton-bar className="h-4 w-32 rounded bg-[#E2E8F0]" />
          </div>
          <div className="flex items-center gap-3">
            <div data-skeleton-bar className="hidden h-4 w-20 rounded bg-[#E2E8F0] sm:block" />
            <div data-skeleton-bar className="hidden h-4 w-20 rounded bg-[#E2E8F0] sm:block" />
            <div data-skeleton-bar className="h-9 w-28 rounded-lg bg-[#087E8B]/20" />
          </div>
        </div>

        <div className="grid gap-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div data-skeleton-bar className="h-5 w-40 rounded-full bg-[#DFF5F5]" />
            <div data-skeleton-bar className="h-9 w-5/6 rounded-lg bg-[#E2E8F0]" />
            <div data-skeleton-bar className="h-9 w-2/3 rounded-lg bg-[#E2E8F0]" />
            <div data-skeleton-bar className="h-4 w-4/5 rounded bg-[#E2E8F0]/80" />
            <div className="flex gap-3 pt-2">
              <div data-skeleton-bar className="h-10 w-36 rounded-lg bg-[#087E8B]/20" />
              <div data-skeleton-bar className="h-10 w-36 rounded-lg bg-[#E2E8F0]" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <div data-skeleton-bar className="h-56 w-full rounded-xl bg-[#F8FAFC] ring-1 ring-[#E2E8F0]" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-5"
            >
              <div data-skeleton-bar className="size-9 rounded-lg bg-[#DFF5F5]" />
              <div data-skeleton-bar className="h-4 w-1/2 rounded bg-[#E2E8F0]" />
              <div data-skeleton-bar className="h-3 w-full rounded bg-[#E2E8F0]/75" />
              <div data-skeleton-bar className="h-3 w-5/6 rounded bg-[#E2E8F0]/75" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
