"use client"

import { CalendarCheck, FileText, Receipt } from "lucide-react"
import { useTranslations } from "next-intl"

import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { Reveal } from "@/components/animations/Reveal"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SectionHeader } from "@/components/shared/SectionHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function WorkSmarterSection() {
  const t = useTranslations("WorkSmarter")

  const steps = [
    {
      id: "step1",
      tag: t("steps.step1Tag"),
      title: t("steps.step1Title"),
      description: t("steps.step1Description"),
      preview: t("steps.step1Preview"),
      icon: CalendarCheck,
    },
    {
      id: "step2",
      tag: t("steps.step2Tag"),
      title: t("steps.step2Title"),
      description: t("steps.step2Description"),
      preview: t("steps.step2Preview"),
      icon: FileText,
    },
    {
      id: "step3",
      tag: t("steps.step3Tag"),
      title: t("steps.step3Title"),
      description: t("steps.step3Description"),
      preview: t("steps.step3Preview"),
      icon: Receipt,
    },
  ]

  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <Reveal className="mb-12">
          <SectionHeader
            eyebrow={t("eyebrow")}
            title={t("heading")}
            description={t("description")}
          />
        </Reveal>

        <StaggerGroup
          useBatch
          className="grid grid-cols-1 gap-6 md:grid-cols-3"
        >
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <InteractiveCard key={step.id}>
                <Card className="flex h-full flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-6 ring-0 transition-colors hover:border-[#087E8B]/40 hover:bg-white hover:shadow-sm">
                  <div>
                    <CardHeader className="px-6 pb-2">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold tracking-wider text-[#087E8B] uppercase">
                          {step.tag}
                        </span>
                        <span
                          data-card-icon
                          className="flex size-9 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]"
                        >
                          <Icon className="size-4" />
                        </span>
                      </div>
                      <CardTitle className="text-lg font-semibold text-[#16324F]">
                        {step.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-6">
                      <p className="text-sm leading-relaxed text-[#64748B]">
                        {step.description}
                      </p>
                    </CardContent>
                  </div>

                  <div className="mt-5 px-6">
                    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#16324F]">
                      {step.preview}
                    </div>
                  </div>
                </Card>
              </InteractiveCard>
            )
          })}
        </StaggerGroup>
      </div>
    </section>
  )
}
