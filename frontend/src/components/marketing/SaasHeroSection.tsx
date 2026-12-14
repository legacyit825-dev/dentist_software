"use client"

import { useRef } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useTranslations } from "next-intl"

import { Magnetic } from "@/components/animations/Magnetic"
import { Reveal } from "@/components/animations/Reveal"
import { SplitTextReveal } from "@/components/animations/SplitText"
import { HeroDashboardPreview } from "@/components/marketing/HeroDashboardPreview"
import { MOTION_CONFIG } from "@/config/motion"
import { gsap, useGSAP } from "@/lib/gsap"

export function SaasHeroSection() {
  const t = useTranslations("SaasHero")
  const sectionRef = useRef<HTMLElement>(null)
  const previewWrapRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const preview = previewWrapRef.current
      const section = sectionRef.current
      if (!preview || !section) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.desktopHover, () => {
        gsap.to(preview, {
          y: -16,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom top",
            scrub: 0.45,
          },
        })
      })
    },
    { scope: sectionRef }
  )

  return (
    <section
      ref={sectionRef}
      className="border-b border-[#E2E8F0] bg-white pt-14 pb-16 sm:pt-18 sm:pb-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Centered SaaS Value Proposition */}
        <div className="mx-auto max-w-3xl text-center">
          <Reveal immediate distance={12} duration={0.5}>
            <p className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase">
              {t("supportingTag")}
            </p>
          </Reveal>

          <SplitTextReveal
            as="h1"
            immediate
            delay={0.08}
            className="mt-3 text-3xl font-semibold tracking-tight text-[#16324F] sm:text-5xl lg:leading-[1.12]"
          >
            {t("heading")}
          </SplitTextReveal>

          <Reveal immediate delay={0.22} distance={16} duration={0.65}>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#64748B] sm:text-lg">
              {t("description")}
            </p>
          </Reveal>

          <Reveal immediate delay={0.32} distance={14} duration={0.55}>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Magnetic className="w-full sm:w-auto">
                <Link
                  href="/register-clinic"
                  className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white shadow-xs transition-all duration-200 hover:bg-[#087E8B]/90 active:scale-[0.98] sm:w-auto"
                >
                  <span>{t("primaryCta")}</span>
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </Magnetic>

              <a
                href="#features"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-6 text-sm font-medium text-[#16324F] transition-all duration-200 hover:border-[#087E8B]/40 hover:bg-[#DFF5F5]/60 hover:text-[#087E8B] active:scale-[0.98] sm:w-auto"
              >
                <span>{t("secondaryCta")}</span>
              </a>
            </div>
          </Reveal>
        </div>

        {/* Realistic Product Dashboard Preview */}
        <div ref={previewWrapRef} className="mt-12 sm:mt-14 will-change-transform">
          <HeroDashboardPreview />
        </div>
      </div>
    </section>
  )
}
