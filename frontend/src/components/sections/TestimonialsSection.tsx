import { Quote, Star } from "lucide-react"

import { SectionHeader } from "@/components/shared/SectionHeader"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { TESTIMONIALS } from "@/data/clinicData"

export function TestimonialsSection() {
  return (
    <section id="testimonials" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div data-reveal-group className="mb-12">
          <div data-reveal-item>
            <SectionHeader
              eyebrow="Patient Stories"
              title="What Our Patients Say"
              description="Feedback from individuals and families who trust our clinical team for ongoing preventive and restorative dental care."
            />
          </div>
        </div>

        <div
          data-reveal-group
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {TESTIMONIALS.map((testimonial) => (
            <Card
              key={testimonial.id}
              data-reveal-item
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-6 ring-0"
            >
              <div>
                <CardHeader className="flex flex-row items-center justify-between px-6 pb-3">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`Rated ${testimonial.rating} out of 5`}
                  >
                    {Array.from({ length: testimonial.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="size-4 fill-[#087E8B] text-[#087E8B]"
                      />
                    ))}
                  </div>
                  <Quote className="size-4 text-[#087E8B]/45" aria-hidden="true" />
                </CardHeader>

                <CardContent className="px-6">
                  <p className="text-sm leading-relaxed text-[#16324F]">
                    &ldquo;{testimonial.quote}&rdquo;
                  </p>
                </CardContent>
              </div>

              <CardFooter className="mt-5 flex-col items-start gap-0.5 border-t border-[#E2E8F0] bg-transparent px-6 pt-4 pb-0">
                <p className="text-sm font-semibold text-[#16324F]">
                  {testimonial.name}
                </p>
                <p className="text-xs text-[#64748B]">{testimonial.treatment}</p>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
