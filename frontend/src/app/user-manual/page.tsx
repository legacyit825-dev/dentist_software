import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { UserManualContent } from "@/components/manual/UserManualContent"
import { SaasFooter } from "@/components/marketing/SaasFooter"
import { SaasNavbar } from "@/components/marketing/SaasNavbar"
import { HomeAnimationsShell } from "@/components/shared/HomeAnimationsShell"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("UserManual")
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  }
}

export default function UserManualPage() {
  return (
    <HomeAnimationsShell>
      <div className="min-h-screen bg-[#F8FAFC] text-[#16324F]">
        <SaasNavbar />
        <UserManualContent />
        <SaasFooter />
      </div>
    </HomeAnimationsShell>
  )
}
