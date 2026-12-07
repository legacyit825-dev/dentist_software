"use client"

import { useEffect, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ShieldAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  getDefaultDashboardPath,
  getLoginPathForRole,
  hasPermission,
} from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import type { Permission, UserRole } from "@/types/saas"

/**
 * Frontend-only Route & Layout Guard (UX Simulation).
 *
 * IMPORTANT: Client-side route guards do NOT provide production security.
 * Real backend API endpoints, server-side session verification, and database
 * tenant isolation checks are required before production deployment.
 */

interface ProtectedRouteGuardProps {
  children: ReactNode
  allowedRoles?: UserRole[]
  requiredPermission?: Permission
  requireClinicSelection?: boolean
  loginPath?: string
}

export function ProtectedRouteGuard({
  children,
  allowedRoles,
  requiredPermission,
  requireClinicSelection = false,
  loginPath,
}: ProtectedRouteGuardProps) {
  const { session, isHydrated } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  const resolvedLoginPath =
    loginPath ??
    (allowedRoles?.length === 1 ? getLoginPathForRole(allowedRoles[0]) : "/clinic-login")

  const needsClinicSelection =
    Boolean(session) &&
    requireClinicSelection &&
    session?.platformRole !== "SUPER_ADMIN" &&
    !session?.activeClinicId

  useEffect(() => {
    if (!isHydrated) return
    if (!session) {
      router.replace(`${resolvedLoginPath}?next=${encodeURIComponent(pathname)}`)
      return
    }
    if (needsClinicSelection) {
      router.replace("/select-clinic")
    }
  }, [isHydrated, session, needsClinicSelection, router, pathname, resolvedLoginPath])

  if (!isHydrated || !session || needsClinicSelection) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className="size-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#087E8B]"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[#64748B]">
            Verifying workspace access...
          </p>
        </div>
      </div>
    )
  }

  const roleAllowed = !allowedRoles || allowedRoles.includes(session.activeRole)
  const permissionAllowed =
    !requiredPermission || hasPermission(session.activeRole, requiredPermission)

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
            Your active role ({session.activeRole}) does not have permission to view
            this protected route. Actual backend authorization will be enforced on the
            server.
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
