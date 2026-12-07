"use client"

import { useState } from "react"
import {
  BarChart3,
  Calendar,
  ClipboardCheck,
  FileText,
  Pill,
  Receipt,
  Stethoscope,
  UserCog,
  Users,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import { SectionHeader } from "@/components/shared/SectionHeader"
import { PRODUCT_MODULE_IDS, type ProductModuleId } from "@/data/marketingData"

function renderModuleIcon(id: ProductModuleId, active: boolean) {
  const cls = cn("size-4 shrink-0", active ? "text-[#087E8B]" : "text-[#64748B]")
  switch (id) {
    case "patient-management":
      return <Users className={cls} />
    case "appointment-scheduling":
      return <Calendar className={cls} />
    case "digital-dental-chart":
      return <Stethoscope className={cls} />
    case "treatment-planning":
      return <ClipboardCheck className={cls} />
    case "prescriptions-notes":
      return <Pill className={cls} />
    case "billing-payments":
      return <Receipt className={cls} />
    case "staff-management":
      return <UserCog className={cls} />
    case "reports-analytics":
      return <BarChart3 className={cls} />
  }
}

export function ProductOverviewSection() {
  const t = useTranslations("ProductOverview")
  const [selectedModule, setSelectedModule] = useState<ProductModuleId>(
    "patient-management"
  )

  return (
    <section id="product" className="bg-[#F8FAFC] py-16 sm:py-20">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div data-reveal-group className="mb-12">
          <div data-reveal-item>
            <SectionHeader
              eyebrow={t("eyebrow")}
              title={t("heading")}
              description={t("description")}
            />
          </div>
        </div>

        <div
          data-reveal-group
          className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
        >
          {/* Left: Interactive 8 Software Module Selector */}
          <div
            data-reveal-item
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-6"
          >
            {PRODUCT_MODULE_IDS.map((moduleId) => {
              const active = selectedModule === moduleId
              return (
                <button
                  key={moduleId}
                  type="button"
                  onClick={() => setSelectedModule(moduleId)}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition-all duration-150",
                    active
                      ? "border-[#087E8B] bg-white shadow-xs"
                      : "border-[#E2E8F0] bg-white/80 hover:border-[#087E8B]/40 hover:bg-white"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex size-8 items-center justify-center rounded-lg",
                        active ? "bg-[#DFF5F5]" : "bg-[#F8FAFC]"
                      )}
                    >
                      {renderModuleIcon(moduleId, active)}
                    </span>
                    <span className="text-sm font-semibold text-[#16324F]">
                      {t(`modules.${moduleId}.title`)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#64748B]">
                    {t(`modules.${moduleId}.summary`)}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Right: Live Interface Preview Panel */}
          <div
            data-reveal-item
            className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs lg:col-span-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#16324F] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-[#DFF5F5]" />
                <span className="text-sm font-semibold">
                  {t(`modules.${selectedModule}.previewTitle`)}
                </span>
              </div>
              <span className="rounded-md bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#DFF5F5]">
                {t("previewTag")}
              </span>
            </div>

            <div className="space-y-4 p-6">
              <p className="text-sm leading-relaxed text-[#64748B]">
                {t(`modules.${selectedModule}.summary`)}
              </p>

              <div className="space-y-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <p className="text-[11px] font-semibold tracking-wider text-[#087E8B] uppercase">
                      {t(`modules.${selectedModule}.row${idx}Label`)}
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#16324F]">
                      {t(`modules.${selectedModule}.row${idx}Value`)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
