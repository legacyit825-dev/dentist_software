"use client"

import { useQuery } from "@tanstack/react-query"
import { Check, CreditCard } from "lucide-react"
import { useTranslations } from "next-intl"

import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"

export default function ClinicSubscriptionPage() {
  const t = useTranslations("DashboardPages.subscription")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")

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
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
      >
        <div className="space-y-6">
          {/* Active Subscription */}
          <Card className="rounded-xl border border-[#087E8B]/30 bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <CreditCard className="size-4 text-[#087E8B]" />
                  <span>{t("activeCardTitle")}</span>
                </CardTitle>
                {currentSubscription ? (
                  <Badge>{currentSubscription.status.toUpperCase()}</Badge>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="px-6 text-sm text-[#64748B]">
              {subLoading ? (
                <p>{t("loading")}</p>
              ) : currentSubscription ? (
                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B] uppercase">
                      {t("currentPlan")}
                    </p>
                    <p className="mt-1 text-base font-semibold text-[#16324F]">
                      {currentSubscription.plan.name}
                    </p>
                    <p className="text-xs text-[#087E8B]">
                      {t("billingCycle", {
                        cycle: currentSubscription.billing_cycle,
                      })}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B] uppercase">
                      {t("planLimits")}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#16324F]">
                      {t("limitsSummary", {
                        staff: currentSubscription.plan.max_staff,
                        patients: currentSubscription.plan.max_patients,
                      })}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {t("dashboardReports", {
                        dashboard: currentSubscription.plan.dashboard_level,
                        reports: currentSubscription.plan.reports_level,
                      })}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B] uppercase">
                      {t("termDates")}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#16324F]">
                      {currentSubscription.starts_on} → {currentSubscription.ends_on}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {t("paidAmount", { amount: currentSubscription.price_paid })}
                    </p>
                  </div>
                </div>
              ) : (
                <p>{t("noSubscription")}</p>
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
                        {isCurrent ? <Badge>{t("currentBadge")}</Badge> : null}
                      </div>
                      <p className="text-xs text-[#64748B]">{plan.description}</p>
                      <p className="mt-2 text-2xl font-semibold text-[#087E8B]">
                        ${plan.price_monthly}
                        <span className="text-xs font-normal text-[#64748B]">
                          {" "}
                          {t("perMonth")}
                        </span>
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-2 border-t border-[#E2E8F0] px-6 pt-4 text-xs text-[#16324F]">
                      <p className="flex items-center gap-2">
                        <Check className="size-3.5 text-[#087E8B]" />
                        <span>{t("staffQuota", { count: plan.max_staff })}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Check className="size-3.5 text-[#087E8B]" />
                        <span>
                          {t("patientQuota", { count: plan.max_patients })}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Check className="size-3.5 text-[#087E8B]" />
                        <span>
                          {t("dashboardReports", {
                            dashboard: plan.dashboard_level,
                            reports: plan.reports_level,
                          })}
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
