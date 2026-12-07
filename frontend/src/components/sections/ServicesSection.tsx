"use client"

import {
  ArrowRight,
  HeartPulse,
  ScanLine,
  ShieldCheck,
  ShieldPlus,
  Smile,
  Stethoscope,
} from "lucide-react"

import { SectionHeader } from "@/components/shared/SectionHeader"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { DENTAL_SERVICES, type DentalService } from "@/data/clinicData"
import { useClinicModal } from "@/providers/ClinicModalProvider"

interface ServicesSectionProps {
  onSelectService?: (service: DentalService) => void
}

function renderServiceIcon(icon: DentalService["icon"]) {
  switch (icon) {
    case "stethoscope":
      return <Stethoscope className="size-5 text-[#087E8B]" />
    case "shield-check":
      return <ShieldCheck className="size-5 text-[#087E8B]" />
    case "smile":
      return <Smile className="size-5 text-[#087E8B]" />
    case "heart-pulse":
      return <HeartPulse className="size-5 text-[#087E8B]" />
    case "shield-plus":
      return <ShieldPlus className="size-5 text-[#087E8B]" />
    case "scan-line":
      return <ScanLine className="size-5 text-[#087E8B]" />
  }
}

export function ServicesSection({ onSelectService }: ServicesSectionProps) {
  const { openServiceDetail } = useClinicModal()
  const handleSelectService = onSelectService ?? openServiceDetail
  return (
    <section
      id="services"
      className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div data-reveal-group className="mb-12">
          <div data-reveal-item>
            <SectionHeader
              eyebrow="Dental Services"
              title="Comprehensive Dental Treatments Under One Roof"
              description="From preventive hygiene visits to restorative implants and clear aligners, every treatment plan is tailored to preserve your natural oral health."
            />
          </div>
        </div>

        <div
          data-reveal-group
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {DENTAL_SERVICES.map((service) => (
            <Card
              key={service.id}
              data-reveal-item
              className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#087E8B]/40 hover:shadow-sm"
            >
              <div>
                <CardHeader className="px-6 pb-3">
                  <div className="mb-3 flex size-11 items-center justify-center rounded-lg bg-[#DFF5F5] transition-colors group-hover:bg-[#087E8B]/15">
                    {renderServiceIcon(service.icon)}
                  </div>
                  <CardTitle className="text-lg font-semibold text-[#16324F]">
                    {service.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="px-6">
                  <CardDescription className="text-sm leading-relaxed text-[#64748B]">
                    {service.shortDescription}
                  </CardDescription>
                </CardContent>
              </div>

              <CardFooter className="mt-5 border-0 bg-transparent px-6 pt-0 pb-0">
                <button
                  type="button"
                  onClick={() => handleSelectService(service)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#087E8B] transition-colors hover:text-[#16324F] focus-visible:outline-2 focus-visible:outline-[#087E8B]"
                >
                  <span>Learn More</span>
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
