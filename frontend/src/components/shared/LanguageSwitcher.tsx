"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Languages } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { cn } from "cn"

import { setLocaleAction } from "@/i18n/actions"
import { SUPPORTED_LOCALES, type AppLocale } from "@/i18n/config"

interface LanguageSwitcherProps {
  variant?: "light" | "dark"
  className?: string
}

export function LanguageSwitcher({
  variant = "light",
  className,
}: LanguageSwitcherProps) {
  const locale = useLocale()
  const t = useTranslations("Nav")
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleSelectLocale(nextLocale: AppLocale) {
    if (nextLocale === locale) return

    startTransition(async () => {
      await setLocaleAction(nextLocale)
      router.refresh()
    })
  }

  const isDark = variant === "dark"

  return (
    <div
      role="group"
      aria-label={t("languageAria")}
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border p-0.5",
        isDark
          ? "border-white/20 bg-white/5"
          : "border-[#E2E8F0] bg-[#F8FAFC]",
        className
      )}
    >
      <span
        className={cn(
          "pl-1.5",
          isDark ? "text-white/75" : "text-[#087E8B]"
        )}
        aria-hidden="true"
      >
        <Languages className="size-3.5" />
      </span>
      {SUPPORTED_LOCALES.map((code) => {
        const active = locale === code
        return (
          <button
            key={code}
            type="button"
            disabled={isPending}
            onClick={() => handleSelectLocale(code)}
            aria-pressed={active}
            className={cn(
              "rounded-md px-2 py-1 text-xs font-semibold uppercase transition-colors",
              active
                ? isDark
                  ? "bg-[#087E8B] text-white"
                  : "bg-[#DFF5F5] text-[#087E8B]"
                : isDark
                  ? "text-white/75 hover:text-white"
                  : "text-[#64748B] hover:text-[#16324F]"
            )}
          >
            {code}
          </button>
        )
      })}
    </div>
  )
}
