"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"

import { Reveal } from "@/components/animations/Reveal"
import { SaasLogo } from "@/components/marketing/SaasLogo"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"
import { Button } from "@/components/ui/button"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations("System")

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <Reveal immediate distance={14} duration={0.45} className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
        <div className="mb-6 flex justify-center">
          <SaasLogo />
        </div>
        <div className="mb-5 flex justify-center">
          <LanguageSwitcher />
        </div>
        <p className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase">
          {t("errorEyebrow")}
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#16324F]">
          {t("errorTitle")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          {t("errorDescription")}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button
            type="button"
            onClick={reset}
            className="h-10 rounded-lg bg-[#087E8B] px-5 text-sm font-medium text-white hover:bg-[#087E8B]/90"
          >
            {t("tryAgain")}
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-5 text-sm font-medium text-[#16324F] transition-colors hover:bg-[#DFF5F5]/60"
          >
            {t("returnHome")}
          </Link>
        </div>
      </Reveal>
    </div>
  )
}
