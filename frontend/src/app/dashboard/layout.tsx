"use client"

import type { ReactNode } from "react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { SUPPORTED_ROLES } from "@/config/roles"

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRouteGuard allowedRoles={SUPPORTED_ROLES} requireClinicSelection>
      {children}
    </ProtectedRouteGuard>
  )
}
