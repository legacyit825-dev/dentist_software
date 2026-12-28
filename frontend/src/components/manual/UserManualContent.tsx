"use client"

import { useState, type ComponentType } from "react"
import Link from "next/link"
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogIn,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import { Reveal } from "@/components/animations/Reveal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/providers/AuthProvider"
import type { UserRole } from "@/types/saas"

type RoleFilter = "ALL" | UserRole

interface ManualSectionConfig {
  id: string
  roles: UserRole[]
  icon: ComponentType<{ className?: string }>
  targetHref: string
  requiresAuth?: boolean
  stepKeys: string[]
  tipKey?: string
}

const MANUAL_SECTIONS: ManualSectionConfig[] = [
  {
    id: "gettingStarted",
    roles: ["CLINIC_ADMIN", "DENTIST", "RECEPTIONIST"],
    icon: LogIn,
    targetHref: "/login",
    stepKeys: ["step1", "step2", "step3", "step4"],
    tipKey: "tip",
  },
  {
    id: "rolesAccess",
    roles: ["CLINIC_ADMIN", "DENTIST", "RECEPTIONIST"],
    icon: ShieldCheck,
    targetHref: "/dashboard",
    requiresAuth: true,
    stepKeys: ["step1", "step2", "step3"],
    tipKey: "tip",
  },
  {
    id: "dashboardOverview",
    roles: ["CLINIC_ADMIN", "DENTIST", "RECEPTIONIST"],
    icon: LayoutDashboard,
    targetHref: "/dashboard",
    requiresAuth: true,
    stepKeys: ["step1", "step2", "step3", "step4"],
    tipKey: "tip",
  },
  {
    id: "patients",
    roles: ["CLINIC_ADMIN", "DENTIST", "RECEPTIONIST"],
    icon: Users,
    targetHref: "/dashboard/patients",
    requiresAuth: true,
    stepKeys: ["step1", "step2", "step3", "step4"],
    tipKey: "tip",
  },
  {
    id: "appointments",
    roles: ["CLINIC_ADMIN", "DENTIST", "RECEPTIONIST"],
    icon: CalendarCheck,
    targetHref: "/dashboard/appointments",
    requiresAuth: true,
    stepKeys: ["step1", "step2", "step3", "step4"],
    tipKey: "tip",
  },
  {
    id: "clinicalOdontogram",
    roles: ["CLINIC_ADMIN", "DENTIST"],
    icon: ClipboardList,
    targetHref: "/dashboard/treatment-plans",
    requiresAuth: true,
    stepKeys: ["step1", "step2", "step3", "step4"],
    tipKey: "tip",
  },
  {
    id: "billing",
    roles: ["CLINIC_ADMIN", "RECEPTIONIST"],
    icon: CreditCard,
    targetHref: "/dashboard/billing",
    requiresAuth: true,
    stepKeys: ["step1", "step2", "step3"],
    tipKey: "tip",
  },
  {
    id: "staffAndAdmin",
    roles: ["CLINIC_ADMIN"],
    icon: Stethoscope,
    targetHref: "/dashboard/staff",
    requiresAuth: true,
    stepKeys: ["step1", "step2", "step3", "step4"],
    tipKey: "tip",
  },
  {
    id: "settingsThemes",
    roles: ["CLINIC_ADMIN", "DENTIST", "RECEPTIONIST"],
    icon: Settings,
    targetHref: "/dashboard/settings",
    requiresAuth: true,
    stepKeys: ["step1", "step2", "step3"],
    tipKey: "tip",
  },
]

const ROLE_CARD_IDS: UserRole[] = ["CLINIC_ADMIN", "DENTIST", "RECEPTIONIST"]

export function UserManualContent() {
  const t = useTranslations("UserManual")
  const tRoles = useTranslations("DashboardShell.roles")
  const { session, isHydrated } = useAuth()

  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL")
  const [activeAnchor, setActiveAnchor] = useState<string>("gettingStarted")

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const visibleSections = MANUAL_SECTIONS.filter((section) => {
    if (roleFilter !== "ALL" && !section.roles.includes(roleFilter)) {
      return false
    }
    if (!normalizedQuery) return true

    const title = t(`sections.${section.id}.title`).toLowerCase()
    const summary = t(`sections.${section.id}.summary`).toLowerCase()
    const stepsText = section.stepKeys
      .map((key) =>
        `${t(`sections.${section.id}.steps.${key}.title`)} ${t(
          `sections.${section.id}.steps.${key}.detail`
        )}`.toLowerCase()
      )
      .join(" ")
    const tipText = section.tipKey
      ? t(`sections.${section.id}.${section.tipKey}`).toLowerCase()
      : ""

    return (
      title.includes(normalizedQuery) ||
      summary.includes(normalizedQuery) ||
      stepsText.includes(normalizedQuery) ||
      tipText.includes(normalizedQuery)
    )
  })

  function handleJumpToSection(sectionId: string) {
    setActiveAnchor(sectionId)
    const target = document.getElementById(`manual-${sectionId}`)
    if (!target) return
    const top = target.getBoundingClientRect().top + window.scrollY - 92
    window.scrollTo({ top, behavior: "smooth" })
  }

  return (
    <main className="bg-[#F8FAFC] pb-20">
      {/* Header Banner */}
      <section className="border-b border-[#E2E8F0] bg-white pt-12 pb-10 sm:pt-14 sm:pb-12">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <Reveal immediate distance={14} duration={0.45}>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#087E8B]/20 bg-[#DFF5F5] px-3 py-1 text-xs font-semibold text-[#087E8B]">
                  <BookOpen className="size-3.5" />
                  <span>{t("eyebrow")}</span>
                </span>
                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#16324F] sm:text-4xl">
                  {t("heading")}
                </h1>
                <p className="mt-3 text-base leading-relaxed text-[#64748B]">
                  {t("subtitle")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 print:hidden">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => window.print()}
                  className="h-10 border-[#E2E8F0] bg-white px-4 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
                >
                  <Printer className="size-4 text-[#087E8B]" />
                  <span>{t("printGuide")}</span>
                </Button>

                {isHydrated && session ? (
                  <Link href="/dashboard">
                    <Button className="h-10 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90">
                      <LayoutDashboard className="size-4" />
                      <span>{t("openDashboard")}</span>
                    </Button>
                  </Link>
                ) : (
                  <Link href="/login">
                    <Button className="h-10 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90">
                      <LogIn className="size-4" />
                      <span>{t("signInBtn")}</span>
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            {/* Search & Role Filter Controls */}
            <div className="mt-8 flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-[#64748B]" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  aria-label={t("searchPlaceholder")}
                  className="h-9 border-[#E2E8F0] bg-white pr-8 pl-9 text-sm"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={t("clearSearch")}
                    className="absolute top-2 right-2.5 rounded p-0.5 text-[#64748B] hover:text-[#16324F]"
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>

              <div
                role="group"
                aria-label={t("filterRoleLabel")}
                className="flex flex-wrap items-center gap-1.5"
              >
                {(["ALL", "CLINIC_ADMIN", "DENTIST", "RECEPTIONIST"] as const).map(
                  (role) => {
                    const active = roleFilter === role
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setRoleFilter(role)}
                        aria-pressed={active}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                          active
                            ? "border-[#087E8B] bg-[#DFF5F5] text-[#087E8B]"
                            : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#087E8B]/40 hover:text-[#16324F]"
                        )}
                      >
                        {role === "ALL" ? t("filterAll") : tRoles(role)}
                      </button>
                    )
                  }
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Main Documentation Grid */}
      <div className="mx-auto mt-8 max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sticky Table of Contents */}
          <aside className="lg:col-span-3 print:hidden">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 lg:sticky lg:top-24">
              <p className="px-2 text-xs font-semibold tracking-wider text-[#64748B] uppercase">
                {t("tocTitle")}
              </p>
              <nav aria-label={t("tocTitle")} className="mt-3 space-y-1">
                {visibleSections.map((section, idx) => {
                  const Icon = section.icon
                  const isActive = activeAnchor === section.id
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => handleJumpToSection(section.id)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors",
                        isActive
                          ? "bg-[#DFF5F5] text-[#087E8B]"
                          : "text-[#16324F] hover:bg-[#F8FAFC] hover:text-[#087E8B]"
                      )}
                    >
                      <Icon className="size-3.5 shrink-0 text-[#087E8B]" />
                      <span className="truncate">
                        {idx + 1}. {t(`sections.${section.id}.title`)}
                      </span>
                    </button>
                  )
                })}
              </nav>

              <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                <p className="font-semibold text-[#16324F]">{t("quickHelpTitle")}</p>
                <p className="mt-1 leading-relaxed text-[#64748B]">
                  {t("quickHelpBody")}
                </p>
                <Link
                  href="/dashboard/settings"
                  className="mt-2.5 inline-flex items-center gap-1 font-medium text-[#087E8B] hover:underline"
                >
                  <span>{t("openSettingsLink")}</span>
                  <ArrowRight className="size-3" />
                </Link>
              </div>
            </div>
          </aside>

          {/* Chapters */}
          <div className="space-y-6 lg:col-span-9">
            {/* Role Summary Reference Cards */}
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <FileText className="size-4 text-[#087E8B]" />
                  <span>{t("roleMatrixTitle")}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 px-6 md:grid-cols-3">
                {ROLE_CARD_IDS.map((roleId) => (
                  <div
                    key={roleId}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <Badge>{tRoles(roleId)}</Badge>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#64748B]">
                      {t(`roleMatrix.${roleId}`)}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {visibleSections.length === 0 ? (
              <Card className="rounded-xl border border-[#E2E8F0] bg-white py-10 text-center ring-0">
                <CardContent className="px-6">
                  <p className="text-sm font-medium text-[#16324F]">
                    {t("noMatchesTitle")}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {t("noMatchesSubtitle")}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("")
                      setRoleFilter("ALL")
                    }}
                    className="mt-4 border-[#E2E8F0] text-xs text-[#16324F]"
                  >
                    {t("resetFilters")}
                  </Button>
                </CardContent>
              </Card>
            ) : (
              visibleSections.map((section, idx) => {
                const Icon = section.icon
                const canLinkDirectly =
                  !section.requiresAuth || Boolean(isHydrated && session)
                const linkHref = canLinkDirectly ? section.targetHref : "/login"
                const linkLabel = canLinkDirectly
                  ? t("openSectionPage")
                  : t("signInToAccess")

                return (
                  <section
                    key={section.id}
                    id={`manual-${section.id}`}
                    className="scroll-mt-24"
                  >
                    <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
                      <CardHeader className="px-6 pb-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]">
                              <Icon className="size-5" />
                            </span>
                            <div>
                              <p className="text-[11px] font-semibold tracking-wider text-[#087E8B] uppercase">
                                {t("chapterLabel", { number: idx + 1 })}
                              </p>
                              <CardTitle className="mt-0.5 text-lg font-semibold text-[#16324F]">
                                {t(`sections.${section.id}.title`)}
                              </CardTitle>
                              <p className="mt-1 text-sm text-[#64748B]">
                                {t(`sections.${section.id}.summary`)}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {section.roles.map((r) => (
                              <Badge key={r} variant="outline">
                                {tRoles(r)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-4 px-6">
                        <ol className="space-y-3">
                          {section.stepKeys.map((stepKey, stepIndex) => (
                            <li
                              key={stepKey}
                              className="flex gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                            >
                              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#087E8B] text-xs font-semibold text-white">
                                {stepIndex + 1}
                              </span>
                              <div>
                                <p className="text-sm font-semibold text-[#16324F]">
                                  {t(`sections.${section.id}.steps.${stepKey}.title`)}
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                                  {t(`sections.${section.id}.steps.${stepKey}.detail`)}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ol>

                        {section.tipKey ? (
                          <div className="rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5]/60 px-4 py-3 text-xs leading-relaxed text-[#16324F]">
                            <span className="font-semibold text-[#087E8B]">
                              {t("tipLabel")}:{" "}
                            </span>
                            {t(`sections.${section.id}.${section.tipKey}`)}
                          </div>
                        ) : null}

                        <div className="flex justify-end pt-1 print:hidden">
                          <Link
                            href={linkHref}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#087E8B] hover:underline"
                          >
                            <span>{linkLabel}</span>
                            <ArrowRight className="size-3.5" />
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  </section>
                )
              })
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
