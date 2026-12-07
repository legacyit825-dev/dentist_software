"use client"

import type { ReactNode } from "react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRouteGuard
      allowedRoles={["SUPER_ADMIN"]}
      loginPath="/platform-login"
    >
      {children}
    </ProtectedRouteGuard>
  )
}
