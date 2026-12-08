"use client"

import Link from "next/link"
import { ArrowRight, LayoutDashboard } from "lucide-react"
import { useTranslations } from "next-intl"

import { useAuth } from "@/providers/AuthProvider"

export function FinalCtaSection() {
  const t = useTranslations("FinalCta")
  const tNav = useTranslations("SaasNav")
  const { session, isHydrated } = useAuth()

  return (
    <section className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-14 sm:py-18">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div
          data-reveal-group
          className="rounded-2xl bg-[#16324F] px-6 py-12 text-center sm:px-12 sm:py-16"
        >
          <div data-reveal-item className="mx-auto max-w-2xl space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {t("heading")}
            </h2>
            <p className="text-base leading-relaxed text-white/80">
              {t("description")}
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-3 sm:flex-row">
              {isHydrated && session ? (
                <Link
                  href="/dashboard"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white transition-colors hover:bg-[#087E8B]/90 sm:w-auto"
                >
                  <LayoutDashboard className="size-4" />
                  <span>
                    {tNav("openDashboard")} ({session.fullName})
                  </span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/register-clinic"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white transition-colors hover:bg-[#087E8B]/90 sm:w-auto"
                  >
                    <span>{t("cta")}</span>
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-white/25 bg-transparent px-6 text-sm font-medium text-white transition-colors hover:bg-white/10 sm:w-auto"
                  >
                    {t("secondary")}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
