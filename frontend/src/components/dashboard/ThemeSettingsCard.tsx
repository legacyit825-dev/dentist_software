"use client"

import { useState } from "react"
import { Check, Moon, Palette, RotateCcw, Sun } from "lucide-react"
import { useTranslations } from "next-intl"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DEFAULT_PAGE_THEME, type PageThemeId } from "@/config/themes"
import { useTheme } from "@/providers/ThemeProvider"

type ThemeFilter = "all" | "light" | "dark"

export function ThemeSettingsCard() {
  const t = useTranslations("DashboardPages.settings.theme")
  const { theme, themes, setTheme, resetTheme } = useTheme()
  const [statusMessage, setStatusMessage] = useState("")
  const [filter, setFilter] = useState<ThemeFilter>("all")

  const filteredThemes = themes.filter((option) => {
    if (filter === "light") return !option.isDark
    if (filter === "dark") return option.isDark
    return true
  })

  function handleSelectTheme(nextId: PageThemeId) {
    setTheme(nextId)
    setStatusMessage(
      t("changedNotice", { theme: t(`options.${nextId}.name`) })
    )
  }

  function handleReset() {
    resetTheme()
    setStatusMessage(
      t("changedNotice", { theme: t(`options.${DEFAULT_PAGE_THEME}.name`) })
    )
  }

  return (
    <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
      <CardHeader className="px-6 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
              <Palette className="size-4 text-[#087E8B]" />
              <span>{t("cardTitle")}</span>
            </CardTitle>
            <p className="mt-1 text-sm text-[#64748B]">{t("cardSubtitle")}</p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={theme === DEFAULT_PAGE_THEME}
            onClick={handleReset}
            className="border-[#E2E8F0] bg-white text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <RotateCcw className="size-3.5 text-[#087E8B]" />
            <span>{t("resetDefault")}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 px-6">
        {statusMessage ? (
          <div className="rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] px-4 py-2.5 text-xs font-medium text-[#16324F]">
            {statusMessage}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "light", "dark"] as const).map((mode) => {
            const active = filter === mode
            const count =
              mode === "all"
                ? themes.length
                : themes.filter((item) =>
                    mode === "dark" ? item.isDark : !item.isDark
                  ).length
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setFilter(mode)}
                aria-pressed={active}
                className={
                  active
                    ? "inline-flex items-center gap-1.5 rounded-lg border border-[#087E8B] bg-[#DFF5F5] px-3 py-1.5 text-xs font-semibold text-[#087E8B]"
                    : "inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] hover:border-[#087E8B]/40 hover:text-[#16324F]"
                }
              >
                <span>{t(`filter.${mode}`)}</span>
                <span className="opacity-75">({count})</span>
              </button>
            )
          })}
        </div>

        <div
          role="radiogroup"
          aria-label={t("cardTitle")}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {filteredThemes.map((option) => {
            const isActive = theme === option.id
            const { preview } = option

            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => handleSelectTheme(option.id)}
                className={
                  isActive
                    ? "group flex flex-col rounded-xl border-2 border-[#087E8B] bg-[#F8FAFC] p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-[#087E8B]"
                    : "group flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition-all hover:border-[#087E8B]/50 hover:bg-[#F8FAFC]/70 focus-visible:outline-2 focus-visible:outline-[#087E8B]"
                }
              >
                {/* Miniature UI Preview */}
                <div
                  className="mb-3.5 w-full overflow-hidden rounded-lg border p-2.5"
                  style={{
                    backgroundColor: preview.background,
                    borderColor: preview.border,
                  }}
                  aria-hidden="true"
                >
                  <div className="flex items-center justify-between gap-2 pb-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: preview.primary }}
                      />
                      <span
                        className="h-2 w-12 rounded-full"
                        style={{ backgroundColor: preview.secondary, opacity: 0.75 }}
                      />
                    </div>
                    <span
                      className="h-3.5 w-9 rounded"
                      style={{ backgroundColor: preview.primary }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div
                      className="col-span-1 space-y-1.5 rounded border p-1.5"
                      style={{
                        backgroundColor: preview.card,
                        borderColor: preview.border,
                      }}
                    >
                      <span
                        className="block h-2 w-full rounded-sm"
                        style={{ backgroundColor: preview.tertiary }}
                      />
                      <span
                        className="block h-1.5 w-4/5 rounded-sm"
                        style={{ backgroundColor: preview.border }}
                      />
                      <span
                        className="block h-1.5 w-3/5 rounded-sm"
                        style={{ backgroundColor: preview.border }}
                      />
                    </div>
                    <div
                      className="col-span-2 space-y-1.5 rounded border p-1.5"
                      style={{
                        backgroundColor: preview.card,
                        borderColor: preview.border,
                      }}
                    >
                      <span
                        className="block h-2 w-2/3 rounded-sm"
                        style={{ backgroundColor: preview.secondary, opacity: 0.75 }}
                      />
                      <span
                        className="block h-1.5 w-full rounded-sm"
                        style={{ backgroundColor: preview.neutral, opacity: 0.35 }}
                      />
                      <div className="flex gap-1 pt-0.5">
                        <span
                          className="h-2.5 w-8 rounded-sm"
                          style={{ backgroundColor: preview.primary }}
                        />
                        <span
                          className="h-2.5 w-8 rounded-sm"
                          style={{ backgroundColor: preview.tertiary }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Theme Header + Active Indicator */}
                <div className="flex w-full items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-[#16324F]">
                        {t(`options.${option.id}.name`)}
                      </span>
                      {option.id === DEFAULT_PAGE_THEME ? (
                        <Badge variant="muted">{t("defaultTag")}</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {t(`options.${option.id}.description`)}
                    </p>
                  </div>

                  {isActive ? (
                    <span
                      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#087E8B] text-white"
                      aria-hidden="true"
                    >
                      <Check className="size-3.5" />
                    </span>
                  ) : null}
                </div>

                {/* Swatches + Mode Badge */}
                <div className="mt-3.5 flex w-full items-center justify-between border-t border-[#E2E8F0] pt-3">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {[
                      preview.primary,
                      preview.secondary,
                      preview.tertiary,
                      preview.background,
                    ].map((hex, index) => (
                      <span
                        key={`${option.id}-swatch-${index}`}
                        className="size-4 rounded-full border border-[#CBD5E1]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
                    {option.isDark ? (
                      <Moon className="size-3 text-[#087E8B]" />
                    ) : (
                      <Sun className="size-3 text-[#087E8B]" />
                    )}
                    <span>{option.isDark ? t("darkMode") : t("lightMode")}</span>
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
