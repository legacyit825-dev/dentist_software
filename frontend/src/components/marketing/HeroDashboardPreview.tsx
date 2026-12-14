"use client"

import { useRef } from "react"
import {
  Activity,
  Calendar,
  ClipboardList,
  DollarSign,
  FileText,
  LayoutDashboard,
  Receipt,
  UserCog,
  Users,
} from "lucide-react"
import { useTranslations } from "next-intl"

import { Counter } from "@/components/animations/Counter"
import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import {
  HERO_PREVIEW_ACTIVITY,
  HERO_PREVIEW_APPOINTMENTS,
} from "@/data/marketingData"
import { gsap, useGSAP } from "@/lib/gsap"

function renderFormattedMetric(raw: string) {
  const match = raw.match(/^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/)
  if (!match) {
    return raw
  }
  const [, prefix, numStr, suffix] = match
  const value = Number(numStr.replace(/,/g, ""))
  if (Number.isNaN(value)) {
    return raw
  }
  const decimals = numStr.includes(".") ? numStr.split(".")[1]?.length ?? 0 : 0
  return (
    <Counter
      value={value}
      prefix={prefix}
      suffix={suffix}
      decimals={decimals}
      immediate
      delay={0.45}
    />
  )
}

export function HeroDashboardPreview() {
  const t = useTranslations("SaasHero")
  const previewRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = previewRef.current
      if (!root) return

      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        const isMobile = window.matchMedia("(max-width: 767px)").matches
        const sidebarRows = root.querySelectorAll("[data-preview-nav]")
        const metricCards = root.querySelectorAll("[data-preview-metric]")
        const scheduleRows = root.querySelectorAll("[data-preview-row]")

        const tl = gsap.timeline({ delay: 0.28 })
        tl.from(root, {
          opacity: 0,
          y: isMobile ? 14 : 26,
          scale: isMobile ? 1 : 0.985,
          duration: scaledDuration(MOTION_CONFIG.durations.moderate),
          ease: MOTION_CONFIG.eases.out,
          clearProps: "transform",
        })

        if (!isMobile && sidebarRows.length > 0) {
          tl.from(
            sidebarRows,
            {
              opacity: 0,
              x: -8,
              duration: 0.35,
              stagger: 0.04,
              ease: MOTION_CONFIG.eases.out,
              clearProps: "transform",
            },
            "-=0.45"
          )
        }

        if (metricCards.length > 0) {
          tl.from(
            metricCards,
            {
              opacity: 0,
              y: 10,
              duration: 0.4,
              stagger: 0.06,
              ease: MOTION_CONFIG.eases.out,
              clearProps: "transform",
            },
            "-=0.35"
          )
        }

        if (scheduleRows.length > 0) {
          tl.from(
            scheduleRows,
            {
              opacity: 0,
              y: 8,
              duration: 0.35,
              stagger: 0.05,
              ease: MOTION_CONFIG.eases.out,
              clearProps: "transform",
            },
            "-=0.25"
          )
        }
      })
    },
    { scope: previewRef }
  )

  const sidebarItems = [
    { label: t("navDashboard"), icon: LayoutDashboard, active: true },
    { label: t("navAppointments"), icon: Calendar, active: false },
    { label: t("navPatients"), icon: Users, active: false },
    { label: t("navChart"), icon: FileText, active: false },
    { label: t("navTreatments"), icon: ClipboardList, active: false },
    { label: t("navBilling"), icon: Receipt, active: false },
    { label: t("navStaff"), icon: UserCog, active: false },
  ]

  return (
    <div
      ref={previewRef}
      className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"
    >
      {/* Window / Preview Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-[#E2E8F0]" aria-hidden="true" />
          <span className="size-2.5 rounded-full bg-[#E2E8F0]" aria-hidden="true" />
          <span className="size-2.5 rounded-full bg-[#E2E8F0]" aria-hidden="true" />
          <span className="ml-2 text-xs font-medium text-[#64748B]">
            app.dentora.example/clinic
          </span>
        </div>
        <span className="rounded-md bg-[#DFF5F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#087E8B]">
          {t("previewBadge")}
        </span>
      </div>

      {/* Product UI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Sidebar Navigation Preview */}
        <aside
          aria-label="Dashboard Sidebar Preview"
          className="hidden border-r border-[#E2E8F0] bg-[#F8FAFC] p-4 lg:col-span-3 lg:block"
        >
          <div className="mb-4 rounded-lg border border-[#E2E8F0] bg-white p-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
              {t("sidebarLabel")}
            </p>
            <p className="mt-0.5 truncate text-xs font-semibold text-[#16324F]">
              {t("sidebarClinic")}
            </p>
          </div>
          <ul className="space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon
              return (
                <li
                  key={item.label}
                  data-preview-nav
                  className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                    item.active
                      ? "bg-[#DFF5F5] text-[#087E8B]"
                      : "text-[#16324F] hover:bg-white/70"
                  }`}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{item.label}</span>
                </li>
              )
            })}
          </ul>
        </aside>

        {/* Main Workspace Preview */}
        <div className="space-y-4 p-4 sm:p-5 lg:col-span-9">
          {/* Top Metrics */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div
              data-preview-metric
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition-colors hover:border-[#087E8B]/30"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#64748B]">
                  {t("metricAppointmentsLabel")}
                </span>
                <Calendar className="size-4 text-[#087E8B]" />
              </div>
              <p className="mt-1.5 text-base font-semibold text-[#16324F]">
                {renderFormattedMetric(t("metricAppointmentsValue"))}
              </p>
            </div>

            <div
              data-preview-metric
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition-colors hover:border-[#087E8B]/30"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#64748B]">
                  {t("metricPatientsLabel")}
                </span>
                <Users className="size-4 text-[#087E8B]" />
              </div>
              <p className="mt-1.5 text-base font-semibold text-[#16324F]">
                {renderFormattedMetric(t("metricPatientsValue"))}
              </p>
            </div>

            <div
              data-preview-metric
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition-colors hover:border-[#087E8B]/30"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#64748B]">
                  {t("metricRevenueLabel")}
                </span>
                <DollarSign className="size-4 text-[#087E8B]" />
              </div>
              <p className="mt-1.5 text-base font-semibold text-[#16324F]">
                {renderFormattedMetric(t("metricRevenueValue"))}
              </p>
            </div>
          </div>

          {/* Appointment Schedule + Recent Activity */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Appointment Schedule Table */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 xl:col-span-8">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold tracking-wide text-[#16324F] uppercase">
                  {t("scheduleTitle")}
                </p>
                <span className="text-[11px] font-medium text-[#087E8B]">
                  {t("upcomingTitle")}
                </span>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {HERO_PREVIEW_APPOINTMENTS.map((row) => (
                  <div
                    key={`${row.time}-${row.patient}`}
                    data-preview-row
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md px-1.5 py-2.5 text-xs transition-colors hover:bg-[#F8FAFC]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#16324F]">
                        {row.time} · {row.patient}
                      </p>
                      <p className="truncate text-[#64748B]">
                        {row.procedure} · {row.clinician} ({row.chair})
                      </p>
                    </div>
                    <span className="rounded-md bg-[#DFF5F5] px-2 py-0.5 text-[11px] font-medium text-[#087E8B]">
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Patient Activity */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 xl:col-span-4">
              <div className="mb-3 flex items-center gap-1.5">
                <Activity className="size-3.5 text-[#087E8B]" />
                <p className="text-xs font-semibold tracking-wide text-[#16324F] uppercase">
                  {t("activityTitle")}
                </p>
              </div>
              <ul className="space-y-2.5">
                {HERO_PREVIEW_ACTIVITY.map((entry) => (
                  <li
                    key={entry.time}
                    className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-xs"
                  >
                    <p className="font-semibold text-[#087E8B]">{entry.time}</p>
                    <p className="mt-0.5 leading-snug text-[#16324F]">
                      {entry.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
