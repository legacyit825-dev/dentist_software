"use client"

import { Info, Receipt } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"

export default function ClinicBillingPage() {
  const { activeClinic } = useAuth()

  return (
    <ProtectedRouteGuard requiredPermission="billing:read" requireClinicSelection>
      <DashboardShell
        title="Billing & Invoices"
        subtitle={`Financial ledger for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/60 p-4 text-xs leading-relaxed text-[#16324F]">
            <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
            <div>
              <strong>Backend Endpoint Pending:</strong>{" "}
              <code className="font-mono">backend/apps/billing/router.py</code>{" "}
              currently has an empty <code className="font-mono">DefaultRouter()</code>{" "}
              with no invoice or payment ViewSets registered under{" "}
              <code className="font-mono">/v1/billing/</code>. Once implemented, this
              screen will query clinic invoices and payment settlements directly from
              Django via Axios + TanStack Query.
            </div>
          </div>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <Receipt className="size-4 text-[#087E8B]" />
                <span>Clinic Billing Integration Checklist</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 px-6 text-xs leading-relaxed text-[#64748B]">
              <p>
                • Register <code className="font-mono">InvoiceViewSet</code> &amp;{" "}
                <code className="font-mono">PaymentViewSet</code> in{" "}
                <code className="font-mono">apps/billing/router.py</code> using{" "}
                <code className="font-mono">ClinicScopedViewSetMixin</code>.
              </p>
              <p>
                • Enforce Django <code className="font-mono">billing-view</code> /{" "}
                <code className="font-mono">billing-manage</code> permissions for{" "}
                <code className="font-mono">clinic-admin</code> and{" "}
                <code className="font-mono">receptionist</code> roles.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
