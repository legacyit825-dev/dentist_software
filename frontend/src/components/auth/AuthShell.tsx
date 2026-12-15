"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useTranslations } from "next-intl"

import { Reveal } from "@/components/animations/Reveal"
import { SaasLogo } from "@/components/marketing/SaasLogo"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"

interface AuthShellProps {
  children: ReactNode
  maxWidthClass?: string
}

export function AuthShell({
  children,
  maxWidthClass = "max-w-5xl",
}: AuthShellProps) {
  const t = useTranslations("AuthCommon")

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#16324F]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label={t("dentoraHome")}
            className="rounded-md focus-visible:outline-2 focus-visible:outline-[#087E8B]"
          >
            <SaasLogo />
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] transition-colors hover:text-[#087E8B]"
            >
              <ArrowLeft className="size-4" />
              <span>{t("publicWebsite")}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className={`mx-auto w-full ${maxWidthClass} px-4 py-10 sm:px-6 lg:px-8`}>
        <Reveal immediate distance={14} duration={0.5}>
          {children}
        </Reveal>
      </main>
    </div>
  )
}
