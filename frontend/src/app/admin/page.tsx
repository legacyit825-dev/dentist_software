"use client"

import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Building2, CreditCard, ShieldCheck, Users } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ROLE_METADATA, ROLE_PERMISSIONS } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"
import type { ClinicWorkspace, SubscriptionPlanId, UserRole } from "@/types/saas"

export default function SuperAdminDashboardPage() {
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const [feedback, setFeedback] = useState("")

  const { data: clinics = [] } = useQuery({
    queryKey: ["platform", "clinics", session?.userId],
    queryFn: () => clinicApiService.getPlatformClinics(session),
    enabled: Boolean(session && session.activeRole === "SUPER_ADMIN"),
  })

  const { data: plans = [] } = useQuery({
    queryKey: ["platform", "plans"],
    queryFn: () => clinicApiService.getSubscriptionPlans(),
  })

  async function handleStatusToggle(clinic: ClinicWorkspace) {
    const nextStatus = clinic.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"
    await clinicApiService.updatePlatformClinic(session, clinic.id, {
      status: nextStatus,
    })
    setFeedback(`Updated ${clinic.name} status to ${nextStatus}.`)
    await queryClient.invalidateQueries({ queryKey: ["platform", "clinics"] })
  }

  async function handlePlanChange(clinicId: string, planId: SubscriptionPlanId) {
    await clinicApiService.updatePlatformClinic(session, clinicId, { planId })
    setFeedback("Subscription plan updated in simulated platform store.")
    await queryClient.invalidateQueries({ queryKey: ["platform", "clinics"] })
  }

  const activeClinics = clinics.filter((c) => c.status === "ACTIVE").length
  const totalMrr = clinics.reduce((sum, c) => sum + c.monthlyRevenueUsd, 0)
  const totalPatients = clinics.reduce((sum, c) => sum + c.patientCount, 0)
  const totalStaff = clinics.reduce((sum, c) => sum + c.staffCount, 0)

  return (
    <ProtectedRouteGuard allowedRoles={["SUPER_ADMIN"]}>
      <DashboardShell
        title="Platform Super Admin"
        subtitle="Multi-tenant dental SaaS subscriptions, clinic tenants, and role governance"
      >
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="flex items-center justify-between px-6">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">
                    Subscribed Clinics
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                    {clinics.length}
                  </p>
                  <p className="mt-0.5 text-xs text-[#087E8B]">
                    {activeClinics} active tenants
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                  <Building2 className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="flex items-center justify-between px-6">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">
                    Estimated MRR
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                    ${totalMrr.toLocaleString()}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">Simulated billing</p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                  <CreditCard className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="flex items-center justify-between px-6">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">
                    Total Staff Accounts
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                    {totalStaff}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">Across all clinics</p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                  <Users className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="flex items-center justify-between px-6">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">
                    Isolated Patient Records
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                    {totalPatients}
                  </p>
                  <p className="mt-0.5 text-xs text-[#087E8B]">
                    Tenant-scoped counts only
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                  <ShieldCheck className="size-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {feedback ? (
            <p className="rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5] px-4 py-2.5 text-xs font-medium text-[#16324F]">
              {feedback}
            </p>
          ) : null}

          {/* Clinics & Subscriptions Table */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                Subscribed Dental Clinics &amp; Plans
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto px-6">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-3 pr-4">Clinic</th>
                    <th className="py-3 pr-4">Tenant ID</th>
                    <th className="py-3 pr-4">Plan</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Staff / Patients</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {clinics.map((clinic) => (
                    <tr key={clinic.id}>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#16324F]">{clinic.name}</p>
                        <p className="text-xs text-[#64748B]">{clinic.city}</p>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#64748B]">
                        {clinic.id}
                      </td>
                      <td className="py-3.5 pr-4">
                        <select
                          aria-label={`Subscription plan for ${clinic.name}`}
                          value={clinic.planId}
                          onChange={(e) =>
                            void handlePlanChange(
                              clinic.id,
                              e.target.value as SubscriptionPlanId
                            )
                          }
                          className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#16324F]"
                        >
                          {plans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (${p.monthlyPriceUsd}/mo)
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge
                          variant={
                            clinic.status === "ACTIVE"
                              ? "default"
                              : clinic.status === "TRIAL"
                                ? "outline"
                                : "muted"
                          }
                        >
                          {clinic.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                        {clinic.staffCount} staff · {clinic.patientCount} patients
                      </td>
                      <td className="py-3.5 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void handleStatusToggle(clinic)}
                          className="h-8 border-[#E2E8F0] text-xs text-[#16324F] hover:bg-[#DFF5F5]/60"
                        >
                          {clinic.status === "ACTIVE" ? "Suspend" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Centralized RBAC Overview */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                Centralized Role &amp; Permission Matrix
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 px-6 md:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(ROLE_METADATA) as UserRole[]).map((role) => (
                <div
                  key={role}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge>{role}</Badge>
                    <span className="text-[11px] font-medium text-[#64748B]">
                      {ROLE_METADATA[role].scope}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    {ROLE_METADATA[role].description}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-[#16324F]">
                    {ROLE_PERMISSIONS[role].length} granted permissions
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
