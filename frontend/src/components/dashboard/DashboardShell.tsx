"use client"

import { useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  Receipt,
  Settings,
  Stethoscope,
  UserCheck,
  UserCog,
  Users,
  X,
} from "lucide-react"
import { cn } from "cn"
import { useTranslations } from "next-intl"

import { Reveal } from "@/components/animations/Reveal"
import { SaasLogo } from "@/components/marketing/SaasLogo"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"
import { EntityAvatar } from "@/components/shared/PhotoAvatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import {
  getNavItemsForRole,
  type DashboardNavItem,
} from "@/config/roles"
import { gsap, useGSAP } from "@/lib/gsap"
import { useClinicPhotos } from "@/lib/photoStorage"
import { useAuth } from "@/providers/AuthProvider"

interface DashboardShellProps {
  children: ReactNode
  title: string
  subtitle?: string
  actions?: ReactNode
}

function renderNavIcon(icon: DashboardNavItem["icon"], active: boolean) {
  const cls = cn("size-4 shrink-0", active ? "text-[#087E8B]" : "text-[#64748B]")
  switch (icon) {
    case "layout-dashboard":
      return <LayoutDashboard className={cls} />
    case "users":
      return <Users className={cls} />
    case "calendar":
      return <Calendar className={cls} />
    case "user-cog":
      return <UserCog className={cls} />
    case "stethoscope":
      return <Stethoscope className={cls} />
    case "file-text":
      return <FileText className={cls} />
    case "clipboard-list":
      return <ClipboardList className={cls} />
    case "pill":
      return <Pill className={cls} />
    case "user-check":
      return <UserCheck className={cls} />
    case "receipt":
      return <Receipt className={cls} />
    case "bar-chart":
      return <BarChart3 className={cls} />
    case "settings":
      return <Settings className={cls} />
    case "credit-card":
      return <CreditCard className={cls} />
  }
}

export function DashboardShell({
  children,
  title,
  subtitle,
  actions,
}: DashboardShellProps) {
  const t = useTranslations("DashboardShell")
  const tAuth = useTranslations("AuthCommon")
  const pathname = usePathname()
  const router = useRouter()
  const { session, activeClinic, userClinics, selectClinic, logout } = useAuth()
  const { getStaffPhoto } = useClinicPhotos(activeClinic?.id ?? "")
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const shellRef = useRef<HTMLDivElement>(null)
  const mobileDrawerRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const drawer = mobileDrawerRef.current
      if (!drawer || !mobileNavOpen) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        gsap.fromTo(
          drawer,
          { opacity: 0, x: -16 },
          {
            opacity: 1,
            x: 0,
            duration: scaledDuration(0.28),
            ease: MOTION_CONFIG.eases.out,
            clearProps: "transform",
          }
        )
      })
    },
    { scope: shellRef, dependencies: [mobileNavOpen] }
  )

  if (!session || !session.activeRole) return null

  const activeRole = session.activeRole
  const roleLabel = t(`roles.${activeRole}`)
  const navItems = getNavItemsForRole(activeRole, activeClinic)

  const getNavLabel = (id: DashboardNavItem["id"]) => {
    switch (id) {
      case "overview":
        return t("nav.overview")
      case "patients":
        return activeRole === "DENTIST" ? t("nav.myPatients") : t("nav.patients")
      case "appointments":
        return t("nav.appointments")
      case "staff":
        return t("nav.staff")
      case "treatments":
        return t("nav.treatments")
      case "clinical":
        return t("nav.clinical")
      case "treatment-plans":
        return t("nav.treatmentPlans")
      case "prescriptions":
        return t("nav.prescriptions")
      case "check-ins":
        return t("nav.checkIns")
      case "billing":
        return activeRole === "RECEPTIONIST"
          ? t("nav.billingPayments")
          : t("nav.billing")
      case "reports":
        return t("nav.reports")
      case "settings":
        return activeRole === "CLINIC_ADMIN"
          ? t("nav.settings")
          : t("nav.userSettings")
      case "subscription":
        return t("nav.subscription")
    }
  }

  async function handleClinicSwitch(clinicId: string) {
    await selectClinic(clinicId)
    router.refresh()
  }

  async function handleLogout() {
    await logout()
    router.push("/login")
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between px-1">
          <Link href="/" aria-label={tAuth("dentoraHome")}>
            <SaasLogo />
          </Link>
        </div>

        {/* Active Clinic Workspace Switcher */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            {t("activeClinicWorkspace")}
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-[#16324F]">
            {activeClinic?.name ?? t("selectClinic")}
          </p>
          {userClinics.length > 1 ? (
            <div className="mt-2.5">
              <label htmlFor="clinic-switcher" className="sr-only">
                {t("switchClinicAria")}
              </label>
              <select
                id="clinic-switcher"
                value={activeClinic?.id ?? ""}
                onChange={(e) => void handleClinicSwitch(e.target.value)}
                className="h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#16324F] outline-none focus-visible:border-[#087E8B]"
              >
                {userClinics.map((clinic) => (
                  <option key={clinic.id} value={clinic.id}>
                    {clinic.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        {/* Role-Filtered Navigation Links */}
        <nav className="space-y-1" aria-label={t("workspaceNavAria")}>
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-[#DFF5F5] text-[#087E8B] shadow-2xs"
                    : "text-[#16324F] hover:translate-x-0.5 hover:bg-[#F8FAFC] hover:text-[#087E8B]"
                )}
              >
                {renderNavIcon(item.icon, isActive)}
                <span>{getNavLabel(item.id)}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="space-y-3 border-t border-[#E2E8F0] p-4">
        <div className="flex items-center gap-2.5 rounded-lg bg-[#F8FAFC] p-3 text-xs">
          <EntityAvatar
            src={getStaffPhoto(session.userId, session.email)}
            name={session.fullName || session.email}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-[#16324F]">
              {session.fullName}
            </span>
            <p className="mt-0.5 truncate text-[#64748B]">{session.email}</p>
            <Badge className="mt-1.5">{roleLabel}</Badge>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <LanguageSwitcher className="w-full justify-center" />
        </div>

        <div className="flex flex-col gap-1.5">
          {userClinics.length > 1 ? (
            <Link
              href="/select-clinic"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
            >
              <Building2 className="size-3.5 text-[#087E8B]" />
              <span>{t("allMyClinics")}</span>
            </Link>
          ) : null}
          <Link
            href="/dashboard/account"
            onClick={() => setMobileNavOpen(false)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
          >
            <Settings className="size-3.5 text-[#087E8B]" />
            <span>{t("accountAndPassword")}</span>
          </Link>
          <Link
            href="/user-manual"
            onClick={() => setMobileNavOpen(false)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
          >
            <BookOpen className="size-3.5 text-[#087E8B]" />
            <span>{t("userManual")}</span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
          >
            <ExternalLink className="size-3.5 text-[#087E8B]" />
            <span>{t("publicWebsite")}</span>
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={handleLogout}
            className="h-9 w-full border-[#E2E8F0] bg-white text-xs font-medium text-[#16324F] hover:bg-[#DFF5F5]/60"
          >
            <LogOut className="size-3.5 text-[#087E8B]" />
            <span>{t("signOut")}</span>
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div ref={shellRef} className="min-h-screen bg-[#F8FAFC] text-[#16324F]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#E2E8F0] bg-white lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Header */}
      <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 lg:hidden">
        <Link href="/" aria-label={tAuth("dentoraHome")}>
          <SaasLogo />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label={t("toggleMenu")}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#16324F] transition-colors hover:bg-[#F8FAFC]"
          >
            {mobileNavOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div
          ref={mobileDrawerRef}
          className="fixed inset-0 top-16 z-40 border-t border-[#E2E8F0] bg-white lg:hidden"
        >
          {sidebarContent}
        </div>
      ) : null}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="border-b border-[#E2E8F0] bg-white px-4 py-5 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-[#16324F] sm:text-2xl">
                  {title}
                </h1>
                <Badge variant="outline">
                  {roleLabel}
                </Badge>
              </div>
              {subtitle ? (
                <p className="mt-0.5 text-sm text-[#64748B]">{subtitle}</p>
              ) : null}
            </div>
            {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          <Reveal immediate distance={10} duration={0.42}>
            {children}
          </Reveal>
        </main>
      </div>
    </div>
  )
}
