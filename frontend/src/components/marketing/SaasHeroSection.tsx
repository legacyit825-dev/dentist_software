"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useTranslations } from "next-intl"

import { HeroDashboardPreview } from "@/components/marketing/HeroDashboardPreview"

export function SaasHeroSection() {
  const t = useTranslations("SaasHero")

  return (
    <section className="border-b border-[#E2E8F0] bg-white pt-14 pb-16 sm:pt-18 sm:pb-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Centered SaaS Value Proposition */}
        <div className="mx-auto max-w-3xl text-center">
          <p
            data-hero-item
            className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase"
          >
            {t("supportingTag")}
          </p>

          <h1
            data-hero-item
            className="mt-3 text-3xl font-semibold tracking-tight text-[#16324F] sm:text-5xl lg:leading-[1.12]"
          >
            {t("heading")}
          </h1>

          <p
            data-hero-item
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#64748B] sm:text-lg"
          >
            {t("description")}
          </p>

          <div
            data-hero-item
            className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link
              href="/register-clinic"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#087E8B]/90 sm:w-auto"
            >
              <span>{t("primaryCta")}</span>
              <ArrowRight className="size-4" />
            </Link>

            <a
              href="#features"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-6 text-sm font-medium text-[#16324F] transition-colors hover:border-[#087E8B]/40 hover:bg-[#DFF5F5]/60 hover:text-[#087E8B] sm:w-auto"
            >
              <span>{t("secondaryCta")}</span>
            </a>
          </div>
        </div>

        {/* Realistic Product Dashboard Preview */}
        <div className="mt-12 sm:mt-14">
          <HeroDashboardPreview />
        </div>
      </div>
    </section>
  )
}
