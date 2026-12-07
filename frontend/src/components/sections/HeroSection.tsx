"use client"

import Image from "next/image"
import { ArrowRight, Calendar, CheckCircle2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HERO_DATA } from "@/data/clinicData"
import { useClinicModal } from "@/providers/ClinicModalProvider"

interface HeroSectionProps {
  onBookAppointment?: () => void
}

export function HeroSection({ onBookAppointment }: HeroSectionProps) {
  const { openAppointment } = useClinicModal()
  const handleBookClick = onBookAppointment ?? (() => openAppointment())
  return (
    <section
      id="home"
      className="border-b border-[#E2E8F0] bg-white py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left column: content & CTAs */}
        <div className="flex flex-col items-start gap-6 lg:col-span-6">
          <span
            data-hero-item
            className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase"
          >
            {HERO_DATA.eyebrow}
          </span>

          <h1
            data-hero-item
            className="text-3xl font-semibold tracking-tight text-[#16324F] sm:text-4xl lg:text-[2.875rem] lg:leading-[1.15]"
          >
            {HERO_DATA.heading}
          </h1>

          <p
            data-hero-item
            className="max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg"
          >
            {HERO_DATA.description}
          </p>

          <div
            data-hero-item
            className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
          >
            <Button
              type="button"
              onClick={handleBookClick}
              className="h-11 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white shadow-xs hover:bg-[#087E8B]/90"
            >
              <Calendar className="size-4" />
              <span>{HERO_DATA.primaryCta}</span>
            </Button>

            <a
              href="#services"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-6 text-sm font-medium text-[#16324F] transition-colors hover:border-[#087E8B]/40 hover:bg-[#DFF5F5]/60 hover:text-[#087E8B]"
            >
              <span>{HERO_DATA.secondaryCta}</span>
              <ArrowRight className="size-4" />
            </a>
          </div>

          <div
            data-hero-item
            className="mt-1 grid w-full grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-6 sm:grid-cols-3"
          >
            {HERO_DATA.trustIndicators.map((indicator) => (
              <div key={indicator} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                <span className="text-xs font-medium leading-snug text-[#16324F] sm:text-sm">
                  {indicator}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: realistic dental clinic photography */}
        <div data-hero-image className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] shadow-sm">
            <Image
              src={HERO_DATA.image}
              alt={HERO_DATA.imageAlt}
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="aspect-[4/3] w-full object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
