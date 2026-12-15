import Link from "next/link"
import { getTranslations } from "next-intl/server"

import { Reveal } from "@/components/animations/Reveal"
import { SaasLogo } from "@/components/marketing/SaasLogo"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"

export default async function NotFound() {
  const t = await getTranslations("System")

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4">
      <Reveal
        immediate
        distance={14}
        duration={0.45}
        className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-xs"
      >
        <div className="mb-6 flex justify-center">
          <SaasLogo />
        </div>
        <div className="mb-5 flex justify-center">
          <LanguageSwitcher />
        </div>
        <p className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase">
          {t("notFoundEyebrow")}
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#16324F]">
          {t("notFoundTitle")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          {t("notFoundDescription")}
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white transition-all duration-200 hover:bg-[#087E8B]/90 active:scale-[0.98]"
          >
            {t("backHome")}
          </Link>
        </div>
      </Reveal>
    </div>
  )
}
