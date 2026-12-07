"use client"

import { Calendar, Phone } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useClinicModal } from "@/providers/ClinicModalProvider"

interface AppointmentCtaSectionProps {
  onBookAppointment?: () => void
}

export function AppointmentCtaSection({
  onBookAppointment,
}: AppointmentCtaSectionProps) {
  const { openAppointment } = useClinicModal()
  const handleBookClick = onBookAppointment ?? (() => openAppointment())
  return (
    <section className="border-y border-[#E2E8F0] bg-[#F8FAFC] py-14 sm:py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div
          data-reveal-group
          className="rounded-2xl bg-[#16324F] px-6 py-10 text-center sm:px-12 sm:py-14"
        >
          <div data-reveal-item className="mx-auto max-w-2xl space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Ready to Take Care of Your Smile?
            </h2>
            <p className="text-base leading-relaxed text-white/80">
              Schedule a routine checkup, preventive cleaning, or specialist consultation
              at a time that works for your family.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
              <Button
                type="button"
                onClick={handleBookClick}
                className="h-11 w-full rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white hover:bg-[#087E8B]/90 sm:w-auto"
              >
                <Calendar className="size-4" />
                <span>Book an Appointment</span>
              </Button>
              <a
                href="#contact"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/25 bg-transparent px-6 text-sm font-medium text-white transition-colors hover:bg-white/10 sm:w-auto"
              >
                <Phone className="size-4" />
                <span>Contact Us</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
