"use client"

import { cn } from "cn"
import { useTranslations } from "next-intl"

interface ClinicLogoProps {
  variant?: "default" | "light"
  className?: string
}

export function ClinicLogo({ variant = "default", className }: ClinicLogoProps) {
  const t = useTranslations("Brand")
  const isLight = variant === "light"

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg border",
          isLight
            ? "border-white/20 bg-white/10 text-white"
            : "border-[#087E8B]/20 bg-[#DFF5F5] text-[#087E8B]"
        )}
        aria-hidden="true"
      >
        {/* Simple tooth-inspired clinical symbol */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <path d="M7.2 4.5C5.3 4.5 4 6.1 4 8.2c0 2.6 1 5.1 1.8 7.5.5 1.5 1.1 3.8 2.2 3.8 1 0 1.4-1.8 1.9-3.3.4-1.2 1.1-1.7 2.1-1.7s1.7.5 2.1 1.7c.5 1.5.9 3.3 1.9 3.3 1.1 0 1.7-2.3 2.2-3.8.8-2.4 1.8-4.9 1.8-7.5 0-2.1-1.3-3.7-3.2-3.7-1.4 0-2.3.6-3.1 1.1-.5.3-1.1.5-1.7.5s-1.2-.2-1.7-.5C9.5 5.1 8.6 4.5 7.2 4.5Z" />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            "text-base font-semibold tracking-tight",
            isLight ? "text-white" : "text-[#16324F]"
          )}
        >
          {t("shortName")}
        </span>
        <span
          className={cn(
            "text-[11px] font-medium tracking-wide uppercase",
            isLight ? "text-white/75" : "text-[#64748B]"
          )}
        >
          {t("subtitle")}
        </span>
      </span>
    </span>
  )
}
