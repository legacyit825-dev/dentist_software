"use client"

import Image from "next/image"
import { Calendar } from "lucide-react"

import { SectionHeader } from "@/components/shared/SectionHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { DENTISTS } from "@/data/clinicData"
import { useClinicModal } from "@/providers/ClinicModalProvider"

interface DentistsSectionProps {
  onBookWithDoctor?: (doctorName: string) => void
}

export function DentistsSection({ onBookWithDoctor }: DentistsSectionProps) {
  const { openAppointment } = useClinicModal()
  const handleBookWithDoctor =
    onBookWithDoctor ?? ((doctorName: string) => openAppointment({ doctorName }))
  return (
    <section id="doctors" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div data-reveal-group className="mb-12">
          <div data-reveal-item>
            <SectionHeader
              eyebrow="Our Dentists"
              title="Meet Our Clinical Dental Team"
              description="Experienced dentists and specialists committed to gentle, ethical, and evidence-based care for every patient."
            />
          </div>
        </div>

        <div
          data-reveal-group
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {DENTISTS.map((dentist) => (
            <Card
              key={dentist.id}
              data-reveal-item
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white pt-0 pb-6 ring-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#087E8B]/40 hover:shadow-sm"
            >
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <Image
                    src={dentist.image}
                    alt={dentist.imageAlt}
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                <CardHeader className="px-6 pt-5 pb-2">
                  <span className="mb-1.5 inline-flex w-fit items-center rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
                    {dentist.specialization}
                  </span>
                  <h3 className="text-lg font-semibold text-[#16324F]">
                    {dentist.name}
                  </h3>
                  <p className="text-sm font-medium text-[#64748B]">
                    {dentist.designation}
                  </p>
                </CardHeader>

                <CardContent className="px-6 pt-1">
                  <p className="text-sm leading-relaxed text-[#64748B]">
                    {dentist.description}
                  </p>
                </CardContent>
              </div>

              <CardFooter className="mt-5 border-0 bg-transparent px-6 pt-0 pb-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleBookWithDoctor(dentist.name)}
                  className="h-9 w-full rounded-lg border-[#E2E8F0] bg-white text-sm font-medium text-[#16324F] hover:border-[#087E8B] hover:bg-[#DFF5F5]/60 hover:text-[#087E8B]"
                >
                  <Calendar className="size-4 text-[#087E8B]" />
                  <span>Book Consultation</span>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
