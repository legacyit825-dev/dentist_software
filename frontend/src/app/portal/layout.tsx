"use client"

import type { ReactNode } from "react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRouteGuard
      allowedRoles={["PATIENT"]}
      requireClinicSelection
      loginPath="/portal-login"
    >
      {children}
    </ProtectedRouteGuard>
  )
}
