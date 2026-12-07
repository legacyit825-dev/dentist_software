"use client"

import Image from "next/image"
import { ArrowRight, CheckCircle2 } from "lucide-react"

import { SectionHeader } from "@/components/shared/SectionHeader"
import { Button } from "@/components/ui/button"
import { ABOUT_DATA } from "@/data/clinicData"

interface AboutSectionProps {
  onLearnMore?: () => void
}

export function AboutSection({ onLearnMore }: AboutSectionProps) {
  function handleLearnMore() {
    if (onLearnMore) {
      onLearnMore()
      return
    }
    document.getElementById("why-choose-us")?.scrollIntoView({ behavior: "smooth" })
  }
  return (
    <section id="about" className="bg-white py-16 sm:py-20">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
        {/* Left: realistic dental clinic interior photo */}
        <div data-reveal-image className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] shadow-sm">
            <Image
              src={ABOUT_DATA.image}
              alt={ABOUT_DATA.imageAlt}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="aspect-[4/3] w-full object-cover object-center"
            />
          </div>
        </div>

        {/* Right: about details */}
        <div data-reveal-group className="flex flex-col items-start gap-6 lg:col-span-6">
          <div data-reveal-item>
            <SectionHeader
              eyebrow={ABOUT_DATA.eyebrow}
              title={ABOUT_DATA.heading}
              description={ABOUT_DATA.description}
              align="left"
            />
          </div>

          <ul data-reveal-item className="space-y-3">
            {ABOUT_DATA.benefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-3 text-sm leading-relaxed text-[#16324F] sm:text-base"
              >
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#087E8B]" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div data-reveal-item>
            <Button
              type="button"
              onClick={handleLearnMore}
              variant="outline"
              className="h-10 rounded-lg border-[#087E8B] bg-white px-5 text-sm font-medium text-[#087E8B] hover:bg-[#DFF5F5] hover:text-[#16324F]"
            >
              <span>Learn More</span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
