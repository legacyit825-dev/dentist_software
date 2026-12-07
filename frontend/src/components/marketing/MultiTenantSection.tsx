"use client"

import { Building2, CheckCircle2, Layers, Lock } from "lucide-react"
import { useTranslations } from "next-intl"

import { SectionHeader } from "@/components/shared/SectionHeader"
import { MULTI_TENANT_PILLAR_IDS } from "@/data/marketingData"

export function MultiTenantSection() {
  const t = useTranslations("MultiTenant")

  const workspaces = [
    { name: t("workspaceAName"), detail: t("workspaceADetail"), tag: "Tenant A" },
    { name: t("workspaceBName"), detail: t("workspaceBDetail"), tag: "Tenant B" },
    { name: t("workspaceCName"), detail: t("workspaceCDetail"), tag: "Tenant C" },
  ]

  return (
    <section
      id="about"
      className="border-y border-[#E2E8F0] bg-[#DFF5F5] py-16 sm:py-20"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left: Multi-tenant principles */}
        <div data-reveal-group className="space-y-6 lg:col-span-6">
          <div data-reveal-item>
            <SectionHeader
              eyebrow={t("eyebrow")}
              title={t("heading")}
              description={t("description")}
              align="left"
            />
          </div>

          <div
            data-reveal-item
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
          >
            {MULTI_TENANT_PILLAR_IDS.map((id) => (
              <div
                key={id}
                className="rounded-xl border border-[#E2E8F0] bg-white p-4"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#16324F]">
                      {t(`pillars.${id}.title`)}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {t(`pillars.${id}.description`)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Multi-Tenant Workspace Diagram */}
        <div
          data-reveal-group
          className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8 lg:col-span-6"
        >
          <div
            data-reveal-item
            className="rounded-xl bg-[#16324F] p-5 text-center text-white"
          >
            <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-lg bg-white/10 text-[#DFF5F5]">
              <Layers className="size-5" />
            </div>
            <p className="text-base font-semibold">{t("diagramTitle")}</p>
            <p className="mt-1 text-xs text-white/75">{t("diagramSubtitle")}</p>
          </div>

          {/* Connector lines */}
          <div
            data-reveal-item
            className="mx-auto grid max-w-md grid-cols-3 gap-4 py-3"
            aria-hidden="true"
          >
            <div className="mx-auto h-6 w-px bg-[#087E8B]/40" />
            <div className="mx-auto h-6 w-px bg-[#087E8B]/40" />
            <div className="mx-auto h-6 w-px bg-[#087E8B]/40" />
          </div>

          <div
            data-reveal-item
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            {workspaces.map((ws) => (
              <div
                key={ws.tag}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                      <Building2 className="size-4" />
                    </span>
                    <Lock className="size-3.5 text-[#087E8B]" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#16324F]">
                    {ws.name}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {ws.detail}
                  </p>
                </div>
                <span className="mt-3 inline-flex w-fit rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#087E8B] ring-1 ring-[#E2E8F0]">
                  {ws.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
