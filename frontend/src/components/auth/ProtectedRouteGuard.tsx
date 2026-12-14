"use client"

import { useEffect, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ShieldAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getDefaultDashboardPath, hasPermission } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import type { Permission, UserRole } from "@/types/saas"

/**
 * Frontend Route & Layout Guard backed by Django `/v1/users/auth/me/` (TanStack Query).
 *
 * Client-side guards control UI routing only; Django ViewSet permissions and
 * `ClinicScopedViewSetMixin` must enforce authorization server-side.
 */

interface ProtectedRouteGuardProps {
  children: ReactNode
  allowedRoles?: UserRole[]
  requiredPermission?: Permission
  requireClinicSelection?: boolean
}

export function ProtectedRouteGuard({
  children,
  allowedRoles,
  requiredPermission,
  requireClinicSelection = false,
}: ProtectedRouteGuardProps) {
  const { session, activeClinic, isHydrated, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isHydrated) return
    if (!session) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [isHydrated, session, router, pathname])

  if (!isHydrated || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className="size-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#087E8B]"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[#64748B]">
            Verifying Django session...
          </p>
        </div>
      </div>
    )
  }

  const missingClinicOrRole =
    !session.activeRole || (requireClinicSelection && !session.activeClinicId)

  if (missingClinicOrRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]">
            <ShieldAlert className="size-6" />
          </div>
          <p className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase">
            Workspace Assignment Required
          </p>
          <h1 className="mt-2 text-xl font-semibold text-[#16324F]">
            Clinic or Role Not Assigned
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            You are signed in as <strong className="text-[#16324F]">{session.email}</strong>,
            but Django returned no active clinic or clinic role (
            <code className="font-mono text-[#16324F]">clinic-admin</code>,{" "}
            <code className="font-mono text-[#16324F]">dentist</code>, or{" "}
            <code className="font-mono text-[#16324F]">receptionist</code>).
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await logout()
                router.push("/login")
              }}
              className="border-[#E2E8F0] text-[#16324F]"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const roleAllowed = !allowedRoles || allowedRoles.includes(session.activeRole!)
  const permissionAllowed =
    !requiredPermission ||
    hasPermission(session.activeRole, requiredPermission, activeClinic)

  if (!roleAllowed || !permissionAllowed) {
    const fallbackRoute = getDefaultDashboardPath(session.activeRole)
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]">
            <ShieldAlert className="size-6" />
          </div>
          <p className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase">
            Access Restricted
          </p>
          <h1 className="mt-2 text-xl font-semibold text-[#16324F]">
            Insufficient Role Permissions
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Your Django-assigned role ({session.activeRole}) does not permit access to
            this route.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href={fallbackRoute}>
              <Button className="w-full bg-[#087E8B] text-white hover:bg-[#087E8B]/90 sm:w-auto">
                Return to My Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
