"use client"

import { useQuery } from "@tanstack/react-query"
import { Check, CreditCard } from "lucide-react"

import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"

export default function ClinicSubscriptionPage() {
  const { session, activeClinic } = useAuth()
  const clinicId = activeClinic?.id ?? ""

  const { data: currentSubscription, isLoading: subLoading } = useQuery({
    queryKey: ["clinic", clinicId, "subscription-current"],
    queryFn: () => clinicApiService.getCurrentSubscription(),
    enabled: Boolean(session && clinicId),
  })

  const { data: plans = [] } = useQuery({
    queryKey: ["clinic", clinicId, "subscription-plans"],
    queryFn: () => clinicApiService.getSubscriptionPlans(),
    enabled: Boolean(session && clinicId),
  })

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:manage_subscription"
      requireClinicSelection
    >
      <DashboardShell
        title="Clinic Subscription"
        subtitle={`Live subscription & seeded plans for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          {/* Active Subscription */}
          <Card className="rounded-xl border border-[#087E8B]/30 bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <CreditCard className="size-4 text-[#087E8B]" />
                  <span>Active Clinic Subscription</span>
                </CardTitle>
                {currentSubscription ? (
                  <Badge>{currentSubscription.status.toUpperCase()}</Badge>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="px-6 text-sm text-[#64748B]">
              {subLoading ? (
                <p>Loading subscription...</p>
              ) : currentSubscription ? (
                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B] uppercase">
                      Current Plan
                    </p>
                    <p className="mt-1 text-base font-semibold text-[#16324F]">
                      {currentSubscription.plan.name}
                    </p>
                    <p className="text-xs text-[#087E8B]">
                      {currentSubscription.billing_cycle} billing
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B] uppercase">
                      Plan Limits
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#16324F]">
                      {currentSubscription.plan.max_staff} staff ·{" "}
                      {currentSubscription.plan.max_patients} patients
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Dashboard: {currentSubscription.plan.dashboard_level} · Reports:{" "}
                      {currentSubscription.plan.reports_level}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B] uppercase">
                      Term Dates
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#16324F]">
                      {currentSubscription.starts_on} → {currentSubscription.ends_on}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Paid: ${currentSubscription.price_paid}
                    </p>
                  </div>
                </div>
              ) : (
                <p>No active subscription found for this clinic.</p>
              )}
            </CardContent>
          </Card>

          {/* Plan Catalog */}
          <StaggerGroup
            immediate
            stagger={0.06}
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            {plans.map((plan) => {
              const isCurrent = currentSubscription?.plan.id === plan.id
              return (
                <InteractiveCard key={plan.id} tilt={false}>
                  <Card
                    className={`flex h-full flex-col justify-between rounded-xl border bg-white py-5 ring-0 ${
                      isCurrent ? "border-[#087E8B] shadow-xs" : "border-[#E2E8F0]"
                    }`}
                  >
                    <CardHeader className="px-6 pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-lg font-semibold text-[#16324F]">
                          {plan.name}
                        </CardTitle>
                        {isCurrent ? <Badge>Current</Badge> : null}
                      </div>
                      <p className="text-xs text-[#64748B]">{plan.description}</p>
                      <p className="mt-2 text-2xl font-semibold text-[#087E8B]">
                        ${plan.price_monthly}
                        <span className="text-xs font-normal text-[#64748B]">
                          {" "}
                          / month
                        </span>
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-2 border-t border-[#E2E8F0] px-6 pt-4 text-xs text-[#16324F]">
                      <p className="flex items-center gap-2">
                        <Check className="size-3.5 text-[#087E8B]" />
                        <span>Up to {plan.max_staff} staff accounts</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Check className="size-3.5 text-[#087E8B]" />
                        <span>Up to {plan.max_patients} patient profiles</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Check className="size-3.5 text-[#087E8B]" />
                        <span>
                          Dashboard: {plan.dashboard_level} · Reports:{" "}
                          {plan.reports_level}
                        </span>
                      </p>
                    </CardContent>
                  </Card>
                </InteractiveCard>
              )
            })}
          </StaggerGroup>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
