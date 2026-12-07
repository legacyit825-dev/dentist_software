"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  UserCog,
  Users,
  X,
} from "lucide-react"
import { cn } from "cn"

import { ClinicLogo } from "@/components/shared/ClinicLogo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  CLINIC_NAV_ITEMS,
  getLoginPathForRole,
  hasPermission,
  PATIENT_PORTAL_NAV_ITEMS,
  PLATFORM_NAV_ITEMS,
  ROLE_METADATA,
  type DashboardNavItem,
} from "@/config/roles"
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
    case "building":
      return <Building2 className={cls} />
    case "calendar":
      return <Calendar className={cls} />
    case "users":
      return <Users className={cls} />
    case "file-text":
      return <FileText className={cls} />
    case "receipt":
      return <Receipt className={cls} />
    case "user-cog":
      return <UserCog className={cls} />
  }
}

export function DashboardShell({
  children,
  title,
  subtitle,
  actions,
}: DashboardShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { session, activeClinic, userClinics, selectClinic, logout } = useAuth()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  if (!session) return null

  const isSuperAdmin = session.activeRole === "SUPER_ADMIN"
  const isPatient = session.activeRole === "PATIENT"
  const roleMeta = ROLE_METADATA[session.activeRole]

  const navItems = isSuperAdmin
    ? PLATFORM_NAV_ITEMS
    : isPatient
      ? PATIENT_PORTAL_NAV_ITEMS
      : CLINIC_NAV_ITEMS.filter((item) =>
          hasPermission(session.activeRole, item.requiredPermission)
        )

  async function handleClinicSwitch(clinicId: string) {
    await selectClinic(clinicId)
    router.refresh()
  }

  async function handleLogout() {
    const targetLoginPath = getLoginPathForRole(session?.activeRole)
    await logout()
    router.push(targetLoginPath)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between px-1">
          <Link href="/" aria-label="Public Homepage">
            <ClinicLogo />
          </Link>
        </div>

        {/* Workspace / Platform Indicator */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            {isSuperAdmin ? "Platform Scope" : "Active Clinic"}
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-[#16324F]">
            {isSuperAdmin ? "Global SaaS Administration" : activeClinic?.name ?? "Select Clinic"}
          </p>
          {!isSuperAdmin && userClinics.length > 1 ? (
            <div className="mt-2.5">
              <label htmlFor="clinic-switcher" className="sr-only">
                Switch active clinic workspace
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

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Workspace Navigation">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[#DFF5F5] text-[#087E8B]"
                    : "text-[#16324F] hover:bg-[#F8FAFC] hover:text-[#087E8B]"
                )}
              >
                {renderNavIcon(item.icon, isActive)}
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="space-y-3 border-t border-[#E2E8F0] p-4">
        <div className="rounded-lg bg-[#F8FAFC] p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-[#16324F]">
              {session.fullName}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[#64748B]">{session.email}</p>
          <Badge className="mt-2">{roleMeta.label}</Badge>
        </div>

        <div className="flex flex-col gap-1.5">
          {!isSuperAdmin && userClinics.length > 1 ? (
            <Link
              href="/select-clinic"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
            >
              <Building2 className="size-3.5 text-[#087E8B]" />
              <span>All My Clinics</span>
            </Link>
          ) : null}
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
          >
            <ExternalLink className="size-3.5 text-[#087E8B]" />
            <span>Public Website</span>
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={handleLogout}
            className="h-9 w-full border-[#E2E8F0] bg-white text-xs font-medium text-[#16324F] hover:bg-[#DFF5F5]/60"
          >
            <LogOut className="size-3.5 text-[#087E8B]" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#16324F]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E2E8F0] bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#16324F]/30"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#E2E8F0] bg-white">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-md border border-[#E2E8F0] text-[#16324F]"
            >
              <X className="size-4" />
            </button>
            <div className="h-full overflow-y-auto">{sidebarContent}</div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation sidebar"
                className="inline-flex size-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#16324F] lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-semibold text-[#16324F] sm:text-xl">
                    {title}
                  </h1>
                  <Badge variant="outline" className="hidden sm:inline-flex">
                    Simulated Mock Mode
                  </Badge>
                </div>
                {subtitle ? (
                  <p className="text-xs text-[#64748B] sm:text-sm">{subtitle}</p>
                ) : null}
              </div>
            </div>

            {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
