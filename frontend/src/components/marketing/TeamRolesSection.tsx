"use client"

import { useRef, useState } from "react"
import {
  Calendar,
  CheckCircle2,
  Stethoscope,
  UserCog,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import { Reveal } from "@/components/animations/Reveal"
import { SectionHeader } from "@/components/shared/SectionHeader"
import { Badge } from "@/components/ui/badge"
import { MOTION_CONFIG } from "@/config/motion"
import { TEAM_ROLE_IDS, type TeamRoleTabId } from "@/data/marketingData"
import { tabCrossfade } from "@/lib/animations"
import { gsap, useGSAP } from "@/lib/gsap"

function renderRoleIcon(id: TeamRoleTabId, active: boolean) {
  const cls = cn("size-4 shrink-0", active ? "text-[#087E8B]" : "text-[#64748B]")
  switch (id) {
    case "clinic-admin":
      return <UserCog className={cls} />
    case "dentist":
      return <Stethoscope className={cls} />
    case "receptionist":
      return <Calendar className={cls} />
  }
}

export function TeamRolesSection() {
  const t = useTranslations("TeamRoles")
  const [selectedRole, setSelectedRole] = useState<TeamRoleTabId>("clinic-admin")
  const panelRef = useRef<HTMLDivElement>(null)
  const mountedRef = useRef(false)

  useGSAP(
    () => {
      if (!mountedRef.current) {
        mountedRef.current = true
        return
      }
      const panel = panelRef.current
      if (!panel) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        tabCrossfade(panel)
      })
    },
    { scope: panelRef, dependencies: [selectedRole] }
  )

  const highlights = t.raw(`items.${selectedRole}.highlights`) as string[]

  return (
    <section
      id="solutions"
      className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <Reveal className="mb-12">
          <SectionHeader
            eyebrow={t("eyebrow")}
            title={t("heading")}
            description={t("description")}
          />
        </Reveal>

        {/* Role Selector Tabs */}
        <Reveal delay={0.08}>
          <div
            className="mb-8 flex flex-wrap justify-center gap-2"
            role="tablist"
            aria-label="Dental Clinic Team Roles"
          >
            {TEAM_ROLE_IDS.map((roleId) => {
              const active = selectedRole === roleId
              return (
                <button
                  key={roleId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedRole(roleId)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98]",
                    active
                      ? "border-[#087E8B] bg-white text-[#087E8B] shadow-xs"
                      : "border-[#E2E8F0] bg-white/70 text-[#16324F] hover:border-[#087E8B]/40 hover:bg-white"
                  )}
                >
                  {renderRoleIcon(roleId, active)}
                  <span>{t(`items.${roleId}.title`)}</span>
                </button>
              )
            })}
          </div>
        </Reveal>

        {/* Role Detail + Interface Preview */}
        <Reveal
          delay={0.14}
          className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8"
        >
          <div
            ref={panelRef}
            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
          >
          <div data-reveal-item className="space-y-4 lg:col-span-6">
            <Badge>{t(`items.${selectedRole}.roleBadge`)}</Badge>
            <h3 className="text-2xl font-semibold text-[#16324F]">
              {t(`items.${selectedRole}.title`)}
            </h3>
            <p className="text-base leading-relaxed text-[#64748B]">
              {t(`items.${selectedRole}.description`)}
            </p>
            <ul className="space-y-2.5 pt-1">
              {highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[#16324F]"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            data-reveal-item
            className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] lg:col-span-6"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3">
              <span className="text-xs font-semibold text-[#16324F]">
                {t(`items.${selectedRole}.previewTitle`)}
              </span>
              <span className="text-[11px] font-medium text-[#087E8B]">
                {t("previewHeader")}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  {t(`items.${selectedRole}.previewStat1Label`)}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#16324F]">
                  {t(`items.${selectedRole}.previewStat1Value`)}
                </p>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  {t(`items.${selectedRole}.previewStat2Label`)}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#087E8B]">
                  {t(`items.${selectedRole}.previewStat2Value`)}
                </p>
              </div>
            </div>

            <div className="px-4 pb-4">
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 text-xs text-[#64748B]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#16324F]">
                    Active Role Permission Scope
                  </span>
                  <Badge variant="outline">
                    {t(`items.${selectedRole}.roleBadge`)}
                  </Badge>
                </div>
                <p className="mt-1.5 leading-relaxed">
                  {t(`items.${selectedRole}.description`)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  </section>
  )
}
