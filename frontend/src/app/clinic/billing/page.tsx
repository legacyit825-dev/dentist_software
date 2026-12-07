"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { hasPermission } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"

export default function ClinicBillingPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const canWrite = hasPermission(session?.activeRole, "billing:write")

  const { data: invoices = [] } = useQuery({
    queryKey: ["clinic", clinicId, "invoices"],
    queryFn: () => clinicApiService.getInvoices(session, clinicId),
    enabled: Boolean(session && clinicId),
  })

  async function handleRecordPayment(invoiceId: string) {
    if (!clinicId) return
    await clinicApiService.recordInvoicePayment(session, clinicId, invoiceId)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "invoices"],
    })
  }

  const totalBilled = invoices.reduce((sum, i) => sum + i.amountUsd, 0)
  const totalPaid = invoices.reduce((sum, i) => sum + i.paidUsd, 0)

  return (
    <ProtectedRouteGuard requiredPermission="billing:read" requireClinicSelection>
      <DashboardShell
        title="Billing & Invoices"
        subtitle={`Tenant-scoped financial ledger for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="px-6">
                <p className="text-xs font-medium text-[#64748B]">Total Billed</p>
                <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                  ${totalBilled.toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="px-6">
                <p className="text-xs font-medium text-[#64748B]">
                  Payments Collected
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#087E8B]">
                  ${totalPaid.toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="px-6">
                <p className="text-xs font-medium text-[#64748B]">
                  Outstanding Balance
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                  ${(totalBilled - totalPaid).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                Clinic Invoices ({invoices.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto px-6">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-3 pr-4">Invoice #</th>
                    <th className="py-3 pr-4">Patient &amp; Service</th>
                    <th className="py-3 pr-4">Due Date</th>
                    <th className="py-3 pr-4">Total / Paid</th>
                    <th className="py-3 pr-4">Status</th>
                    {canWrite ? <th className="py-3 text-right">Action</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#16324F]">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#16324F]">
                          {inv.patientName}
                        </p>
                        <p className="text-xs text-[#64748B]">{inv.serviceSummary}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                        {inv.dueDate}
                      </td>
                      <td className="py-3.5 pr-4 text-xs">
                        <span className="font-semibold text-[#16324F]">
                          ${inv.amountUsd}
                        </span>{" "}
                        <span className="text-[#64748B]">(${inv.paidUsd} paid)</span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={inv.status === "PAID" ? "default" : "outline"}>
                          {inv.status}
                        </Badge>
                      </td>
                      {canWrite ? (
                        <td className="py-3.5 text-right">
                          {inv.status !== "PAID" ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => void handleRecordPayment(inv.id)}
                              className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                            >
                              Record Payment
                            </Button>
                          ) : (
                            <span className="text-xs text-[#64748B]">Paid in full</span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
