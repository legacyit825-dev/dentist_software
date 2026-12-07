"use client"

import { Award, Heart, Microscope, ShieldCheck, UserCheck } from "lucide-react"

import { SectionHeader } from "@/components/shared/SectionHeader"
import { Button } from "@/components/ui/button"
import { WHY_CHOOSE_ITEMS, type WhyChooseItem } from "@/data/clinicData"
import { useClinicModal } from "@/providers/ClinicModalProvider"

interface WhyChooseUsSectionProps {
  onBookAppointment?: () => void
}

function renderWhyIcon(icon: WhyChooseItem["icon"]) {
  switch (icon) {
    case "award":
      return <Award className="size-5 text-[#087E8B]" />
    case "microscope":
      return <Microscope className="size-5 text-[#087E8B]" />
    case "shield-check":
      return <ShieldCheck className="size-5 text-[#087E8B]" />
    case "user-check":
      return <UserCheck className="size-5 text-[#087E8B]" />
    case "heart":
      return <Heart className="size-5 text-[#087E8B]" />
  }
}

export function WhyChooseUsSection({ onBookAppointment }: WhyChooseUsSectionProps) {
  const { openAppointment } = useClinicModal()
  const handleBookClick = onBookAppointment ?? (() => openAppointment())
  return (
    <section
      id="why-choose-us"
      className="border-y border-[#E2E8F0] bg-[#DFF5F5] py-16 sm:py-20"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
        {/* Left column */}
        <div data-reveal-group className="flex flex-col items-start gap-6 lg:col-span-5">
          <div data-reveal-item>
            <SectionHeader
              eyebrow="Why Choose Us"
              title="Why Patients Trust Our Dental Care."
              description="We pair clinical rigor with thoughtful communication so patients feel informed, respected, and comfortable at every stage of care."
              align="left"
            />
          </div>

          <div
            data-reveal-item
            className="w-full rounded-xl border border-[#E2E8F0] bg-white p-6"
          >
            <p className="text-sm font-semibold text-[#16324F]">
              Consistent Clinical Standards
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
              Every appointment includes an unhurried clinical review, digital record
              keeping, and clear cost estimates prior to treatment.
            </p>
            <div className="mt-5">
              <Button
                type="button"
                onClick={handleBookClick}
                className="h-10 rounded-lg bg-[#087E8B] px-5 text-sm font-medium text-white hover:bg-[#087E8B]/90"
              >
                Schedule Your Visit
              </Button>
            </div>
          </div>
        </div>

        {/* Right column: 5 trust pillars */}
        <div data-reveal-group className="grid grid-cols-1 gap-4 lg:col-span-7">
          {WHY_CHOOSE_ITEMS.map((item) => (
            <div
              key={item.id}
              data-reveal-item
              className="flex items-start gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#087E8B]/40"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#DFF5F5]">
                {renderWhyIcon(item.icon)}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[#16324F]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
