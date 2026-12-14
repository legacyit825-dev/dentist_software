"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, Info, Minus } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import { Counter } from "@/components/animations/Counter"
import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { Magnetic } from "@/components/animations/Magnetic"
import { Reveal } from "@/components/animations/Reveal"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SectionHeader } from "@/components/shared/SectionHeader"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  MARKETING_PRICING_PLANS,
  PRICING_COMPARISON_ROWS,
  PRICING_IS_PLACEHOLDER,
  type BillingCycle,
} from "@/config/pricing"

export function PricingSection() {
  const t = useTranslations("Pricing")
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly")

  return (
    <section
      id="pricing"
      className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <Reveal>
            <SectionHeader
              eyebrow={t("eyebrow")}
              title={t("heading")}
              description={t("description")}
            />
          </Reveal>

          {/* Monthly / Annual Billing Toggle */}
          <Reveal delay={0.1} className="mt-7 flex flex-col items-center justify-center gap-3">
            <div
              role="group"
              aria-label="Billing Cycle"
              className="relative inline-flex items-center rounded-xl border border-[#E2E8F0] bg-white p-1"
            >
              <button
                type="button"
                aria-pressed={billingCycle === "monthly"}
                onClick={() => setBillingCycle("monthly")}
                className={cn(
                  "rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.98]",
                  billingCycle === "monthly"
                    ? "bg-[#087E8B] text-white shadow-xs"
                    : "text-[#64748B] hover:text-[#16324F]"
                )}
              >
                {t("monthly")}
              </button>
              <button
                type="button"
                aria-pressed={billingCycle === "annual"}
                onClick={() => setBillingCycle("annual")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.98]",
                  billingCycle === "annual"
                    ? "bg-[#087E8B] text-white shadow-xs"
                    : "text-[#64748B] hover:text-[#16324F]"
                )}
              >
                <span>{t("annual")}</span>
              </button>
            </div>

            {PRICING_IS_PLACEHOLDER ? (
              <p className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs text-[#64748B]">
                <Info className="size-3.5 shrink-0 text-[#087E8B]" />
                <span>{t("placeholderNotice")}</span>
              </p>
            ) : null}
          </Reveal>
        </div>

        {/* 3 Plan Cards */}
        <StaggerGroup useBatch className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {MARKETING_PRICING_PLANS.map((plan) => {
            const displayPrice =
              billingCycle === "monthly"
                ? plan.monthlyPlaceholderUsd
                : plan.annualMonthlyPlaceholderUsd
            const features = t.raw(`plans.${plan.nameKey}.features`) as string[]

            return (
              <InteractiveCard key={plan.id} tilt={false}>
                <Card
                  className={cn(
                    "flex h-full flex-col justify-between rounded-2xl border bg-white py-7 ring-0 transition-colors duration-200",
                    plan.recommended
                      ? "border-[#087E8B] shadow-sm"
                      : "border-[#E2E8F0] hover:border-[#087E8B]/40 hover:shadow-xs"
                  )}
                >
                  <div>
                    <CardHeader className="px-6 pb-4">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-xl font-semibold text-[#16324F]">
                          {t(`plans.${plan.nameKey}.name`)}
                        </CardTitle>
                        {plan.recommended ? (
                          <Badge>{t("recommended")}</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-[#64748B]">
                        {t(`plans.${plan.nameKey}.description`)}
                      </p>

                      <div className="mt-5 flex items-baseline gap-1.5">
                        <span className="text-4xl font-semibold tracking-tight text-[#16324F]">
                          <Counter
                            value={displayPrice}
                            prefix="$"
                            localeFormat={false}
                          />
                        </span>
                        <span className="text-sm text-[#64748B]">
                          {t("perMonth")}
                        </span>
                      </div>
                      {billingCycle === "annual" ? (
                        <p className="mt-1 text-xs font-medium text-[#087E8B]">
                          {t("annualTag")}
                        </p>
                      ) : null}
                    </CardHeader>

                    <CardContent className="border-t border-[#E2E8F0] px-6 pt-5">
                      <ul className="space-y-3">
                        {features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2.5 text-sm text-[#16324F]"
                          >
                            <Check className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </div>

                  <CardFooter className="mt-6 border-0 bg-transparent px-6 pt-0 pb-0">
                    {plan.recommended ? (
                      <Magnetic className="w-full">
                        <Link
                          href={plan.ctaHref}
                          className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#087E8B] text-sm font-medium text-white transition-all duration-200 hover:bg-[#087E8B]/90 active:scale-[0.98]"
                        >
                          <span>{t("getStarted")}</span>
                          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Link>
                      </Magnetic>
                    ) : (
                      <Link
                        href={plan.ctaHref}
                        className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white text-sm font-medium text-[#16324F] transition-all duration-200 hover:border-[#087E8B] hover:bg-[#DFF5F5]/60 hover:text-[#087E8B] active:scale-[0.98]"
                      >
                        <span>{t("getStarted")}</span>
                        <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </Link>
                    )}
                  </CardFooter>
                </Card>
              </InteractiveCard>
            )
          })}
        </StaggerGroup>

        {/* Feature Comparison Table */}
        <Reveal delay={0.1} className="mt-12 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          <div className="border-b border-[#E2E8F0] px-6 py-4">
            <h3 className="text-base font-semibold text-[#16324F]">
              {t("comparisonTitle")}
            </h3>
          </div>
          <div className="overflow-x-auto px-6 py-2">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                  <th className="py-3.5 pr-4">{t("comparisonFeatureHeader")}</th>
                  <th className="px-4 py-3.5 text-center">
                    {t("plans.starter.name")}
                  </th>
                  <th className="px-4 py-3.5 text-center text-[#087E8B]">
                    {t("plans.professional.name")}
                  </th>
                  <th className="py-3.5 pl-4 text-center">
                    {t("plans.enterprise.name")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {PRICING_COMPARISON_ROWS.map((row) => {
                  const renderCell = (value: string | boolean) =>
                    value ? (
                      <span
                        className="inline-flex size-6 items-center justify-center rounded-full bg-[#DFF5F5] text-[#087E8B]"
                        aria-label={t("included")}
                      >
                        <Check className="size-3.5" />
                      </span>
                    ) : (
                      <span
                        className="inline-flex size-6 items-center justify-center text-[#64748B]/60"
                        aria-label={t("notIncluded")}
                      >
                        <Minus className="size-3.5" />
                      </span>
                    )

                  return (
                    <tr key={row.id}>
                      <td className="py-3.5 pr-4 font-medium text-[#16324F]">
                        {t(`comparisonRows.${row.id}`)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {renderCell(row.starter)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {renderCell(row.professional)}
                      </td>
                      <td className="py-3.5 pl-4 text-center">
                        {renderCell(row.enterprise)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
