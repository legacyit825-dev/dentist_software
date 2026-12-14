"use client"

import Link from "next/link"
import { ArrowRight, LayoutDashboard } from "lucide-react"
import { useTranslations } from "next-intl"

import { Magnetic } from "@/components/animations/Magnetic"
import { Reveal } from "@/components/animations/Reveal"
import { SplitTextReveal } from "@/components/animations/SplitText"
import { useAuth } from "@/providers/AuthProvider"

export function FinalCtaSection() {
  const t = useTranslations("FinalCta")
  const tNav = useTranslations("SaasNav")
  const { session, isHydrated } = useAuth()

  return (
    <section className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-14 sm:py-18">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <Reveal className="rounded-2xl bg-[#16324F] px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="mx-auto max-w-2xl space-y-4">
            <SplitTextReveal
              as="h2"
              className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
            >
              {t("heading")}
            </SplitTextReveal>
            <p className="text-base leading-relaxed text-white/80">
              {t("description")}
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-3 sm:flex-row">
              {isHydrated && session ? (
                <Magnetic className="w-full sm:w-auto">
                  <Link
                    href="/dashboard"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white transition-all duration-200 hover:bg-[#087E8B]/90 active:scale-[0.98] sm:w-auto"
                  >
                    <LayoutDashboard className="size-4" />
                    <span>
                      {tNav("openDashboard")} ({session.fullName})
                    </span>
                  </Link>
                </Magnetic>
              ) : (
                <>
                  <Magnetic className="w-full sm:w-auto">
                    <Link
                      href="/register-clinic"
                      className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white transition-all duration-200 hover:bg-[#087E8B]/90 active:scale-[0.98] sm:w-auto"
                    >
                      <span>{t("cta")}</span>
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                  </Magnetic>
                  <Link
                    href="/login"
                    className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-white/25 bg-transparent px-6 text-sm font-medium text-white transition-all duration-200 hover:bg-white/10 active:scale-[0.98] sm:w-auto"
                  >
                    {t("secondary")}
                  </Link>
                </>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
