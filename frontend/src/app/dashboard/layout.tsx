"use client"

import type { ReactNode } from "react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { CLINIC_STAFF_ROLES } from "@/config/roles"

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRouteGuard
      allowedRoles={CLINIC_STAFF_ROLES}
      requireClinicSelection
      loginPath="/clinic-login"
    >
      {children}
    </ProtectedRouteGuard>
  )
}
