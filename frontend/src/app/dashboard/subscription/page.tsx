"use client"

import { CreditCard, Info } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"

export default function ClinicSubscriptionPage() {
  const { activeClinic } = useAuth()

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:manage_subscription"
      requireClinicSelection
    >
      <DashboardShell
        title="Clinic Subscription"
        subtitle={`Plan & subscription status for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/60 p-4 text-xs leading-relaxed text-[#16324F]">
            <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
            <div>
              <strong>Backend Endpoint Pending:</strong>{" "}
              <code className="font-mono">backend/apps/subscriptions/router.py</code>{" "}
              currently has an empty <code className="font-mono">DefaultRouter()</code>.
              Although <code className="font-mono">Plan</code> and{" "}
              <code className="font-mono">Subscription</code> models are migrated and
              seeded in MySQL, no REST API endpoint under{" "}
              <code className="font-mono">/v1/subscriptions/</code> is exposed yet.
            </div>
          </div>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <CreditCard className="size-4 text-[#087E8B]" />
                <span>Required Backend Endpoints</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 px-6 text-xs leading-relaxed text-[#64748B]">
              <p>
                • <code className="font-mono">GET /v1/subscriptions/plans/</code> —
                list seeded subscription plans (<code className="font-mono">Plan</code>).
              </p>
              <p>
                • <code className="font-mono">GET /v1/subscriptions/current/</code>{" "}
                — fetch active clinic subscription for{" "}
                <code className="font-mono">request.user.clinic</code>.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
