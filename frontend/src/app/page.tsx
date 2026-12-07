import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"

import { FaqSection } from "@/components/marketing/FaqSection"
import { FeaturesSection } from "@/components/marketing/FeaturesSection"
import { FinalCtaSection } from "@/components/marketing/FinalCtaSection"
import { MultiTenantSection } from "@/components/marketing/MultiTenantSection"
import { PricingSection } from "@/components/marketing/PricingSection"
import { ProductOverviewSection } from "@/components/marketing/ProductOverviewSection"
import { SaasFooter } from "@/components/marketing/SaasFooter"
import { SaasHeroSection } from "@/components/marketing/SaasHeroSection"
import { SaasNavbar } from "@/components/marketing/SaasNavbar"
import { TeamRolesSection } from "@/components/marketing/TeamRolesSection"
import { WorkSmarterSection } from "@/components/marketing/WorkSmarterSection"
import { HomeAnimationsShell } from "@/components/shared/HomeAnimationsShell"

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("Metadata"),
    getLocale(),
  ])

  return {
    title: t("homeTitle"),
    description: t("homeDescription"),
    openGraph: {
      title: t("homeTitle"),
      description: t("homeDescription"),
      type: "website",
      locale,
    },
  }
}

export default function HomePage() {
  return (
    <HomeAnimationsShell>
      <SaasNavbar />
      <main>
        <SaasHeroSection />
        <ProductOverviewSection />
        <FeaturesSection />
        <TeamRolesSection />
        <MultiTenantSection />
        <WorkSmarterSection />
        <PricingSection />
        <FaqSection />
        <FinalCtaSection />
      </main>
      <SaasFooter />
    </HomeAnimationsShell>
  )
}
