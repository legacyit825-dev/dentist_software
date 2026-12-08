"use client"

import Link from "next/link"
import { Info, UserCog } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"

export default function ClinicStaffManagementPage() {
  const { session, activeClinic } = useAuth()

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:manage_staff"
      requireClinicSelection
    >
      <DashboardShell
        title="Dentists & Staff Management"
        subtitle={`Clinic staff directory and invitations for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/60 p-4 text-xs leading-relaxed text-[#16324F]">
            <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
            <div>
              <strong>Backend Endpoints Pending (Phase 6):</strong> Currently{" "}
              <code className="font-mono">backend/apps/users/urls.py</code> only
              exposes <code className="font-mono">/v1/users/auth/login/</code>,{" "}
              <code className="font-mono">logout/</code>, and{" "}
              <code className="font-mono">me/</code>, while{" "}
              <code className="font-mono">apps/users/router.py</code> is empty.
              To enable live staff management here, expose{" "}
              <code className="font-mono">GET/POST /v1/users/staff/</code>,{" "}
              <code className="font-mono">PATCH /v1/users/staff/{"{id}"}/</code>,
              and <code className="font-mono">/v1/users/invitations/</code> (scoped
              to <code className="font-mono">dentist</code> and{" "}
              <code className="font-mono">receptionist</code> roles via{" "}
              <code className="font-mono">ClinicScopedViewSetMixin</code>).
            </div>
          </div>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <UserCog className="size-4 text-[#087E8B]" />
                <span>Authenticated Clinic Admin</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {session ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#16324F]">
                      {session.fullName}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {session.email} · User ID #{session.userId}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {session.backendRole?.slug ?? session.activeRole}
                    </Badge>
                    <Badge>{session.isActive ? "ACTIVE" : "INACTIVE"}</Badge>
                  </div>
                </div>
              ) : null}

              <div className="mt-4 text-xs text-[#64748B]">
                Return to{" "}
                <Link
                  href="/dashboard"
                  className="font-medium text-[#087E8B] hover:underline"
                >
                  Overview
                </Link>{" "}
                or manage services under{" "}
                <Link
                  href="/dashboard/treatments"
                  className="font-medium text-[#087E8B] hover:underline"
                >
                  Treatments
                </Link>
                .
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
