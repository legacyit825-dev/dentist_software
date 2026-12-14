"use client"

import {
  BarChart3,
  Calendar,
  ClipboardCheck,
  Receipt,
  Stethoscope,
  UserCog,
  Users,
} from "lucide-react"
import { useTranslations } from "next-intl"

import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { Reveal } from "@/components/animations/Reveal"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SectionHeader } from "@/components/shared/SectionHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FEATURE_IDS, type FeatureId } from "@/data/marketingData"

function renderFeatureIcon(id: FeatureId) {
  switch (id) {
    case "patient-management":
      return <Users className="size-5 text-[#087E8B]" />
    case "appointment-scheduling":
      return <Calendar className="size-5 text-[#087E8B]" />
    case "digital-dental-chart":
      return <Stethoscope className="size-5 text-[#087E8B]" />
    case "treatment-planning":
      return <ClipboardCheck className="size-5 text-[#087E8B]" />
    case "billing-payments":
      return <Receipt className="size-5 text-[#087E8B]" />
    case "reports-analytics":
      return <BarChart3 className="size-5 text-[#087E8B]" />
    case "staff-management":
      return <UserCog className="size-5 text-[#087E8B]" />
  }
}

export function FeaturesSection() {
  const t = useTranslations("Features")

  return (
    <section
      id="features"
      className="border-t border-[#E2E8F0] bg-white py-16 sm:py-20"
    >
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
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {FEATURE_IDS.map((featureId) => (
            <InteractiveCard key={featureId}>
              <Card className="group h-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-6 ring-0 transition-colors duration-200 hover:border-[#087E8B]/40 hover:bg-white hover:shadow-sm">
                <CardHeader className="px-6 pb-2">
                  <div
                    data-card-icon
                    className="mb-3 flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5]"
                  >
                    {renderFeatureIcon(featureId)}
                  </div>
                  <CardTitle className="text-base font-semibold text-[#16324F]">
                    {t(`items.${featureId}.title`)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-6">
                  <p className="text-sm leading-relaxed text-[#64748B]">
                    {t(`items.${featureId}.description`)}
                  </p>
                </CardContent>
              </Card>
            </InteractiveCard>
          ))}
        </StaggerGroup>
      </div>
    </section>
  )
}
