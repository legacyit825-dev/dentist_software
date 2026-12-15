"use client"

import { useQuery } from "@tanstack/react-query"
import {
  Calendar,
  ClipboardList,
  DollarSign,
  Receipt,
  Stethoscope,
  Users,
} from "lucide-react"
import { useTranslations } from "next-intl"

import { Counter } from "@/components/animations/Counter"
import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"

export default function ClinicReportsPage() {
  const t = useTranslations("DashboardPages.reports")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")

  const { data: summary } = useQuery({
    queryKey: ["clinic", clinicId, "dashboard-summary"],
    queryFn: () => clinicApiService.getDashboardSummary(),
    enabled: Boolean(session && clinicId),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const { data: appointments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "appointments"],
    queryFn: () => clinicApiService.getAppointments(),
    enabled: Boolean(session && clinicId),
  })

  const { data: treatments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "treatments"],
    queryFn: () => clinicApiService.getTreatments(),
    enabled: Boolean(session && clinicId),
  })

  const { data: services = [] } = useQuery({
    queryKey: ["clinic", clinicId, "services"],
    queryFn: () => clinicApiService.getServices(),
    enabled: Boolean(session && clinicId),
  })

  const completedAppts = appointments.filter((a) => a.status === "completed").length
  const cancelledAppts = appointments.filter(
    (a) => a.status === "cancelled" || a.status === "no_show"
  ).length
  const completedTreatments = treatments.filter((t) => t.status === "completed").length

  const revenueMonthNum = Number(summary?.revenue_month ?? 0)
  const outstandingNum = Number(summary?.outstanding_balance ?? 0)

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:view_reports"
      requireClinicSelection
    >
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
      >
        <div className="space-y-6">
          <StaggerGroup
            immediate
            stagger={0.06}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <InteractiveCard tilt={false}>
              <Card className="h-full rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      {t("patients")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      <Counter
                        value={summary?.total_active_patients ?? patients.length}
                        immediate
                      />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {t("activeInClinic", {
                        count: patients.filter((p) => p.is_active).length,
                      })}
                    </p>
                  </div>
                  <div
                    data-card-icon
                    className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]"
                  >
                    <Users className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </InteractiveCard>

            <InteractiveCard tilt={false}>
              <Card className="h-full rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      {t("appointments")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      <Counter value={appointments.length} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {t("apptSummary", {
                        completed: completedAppts,
                        cancelled: cancelledAppts,
                      })}
                    </p>
                  </div>
                  <div
                    data-card-icon
                    className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]"
                  >
                    <Calendar className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </InteractiveCard>

            <InteractiveCard tilt={false}>
              <Card className="h-full rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      {t("treatments")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#087E8B]">
                      <Counter value={treatments.length} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {t("completedCount", { count: completedTreatments })}
                    </p>
                  </div>
                  <div
                    data-card-icon
                    className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]"
                  >
                    <ClipboardList className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </InteractiveCard>

            <InteractiveCard tilt={false}>
              <Card className="h-full rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      {t("catalogServices")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      <Counter value={services.length} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {t("activeCount", {
                        count: services.filter((s) => s.is_active).length,
                      })}
                    </p>
                  </div>
                  <div
                    data-card-icon
                    className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]"
                  >
                    <Stethoscope className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </InteractiveCard>
          </StaggerGroup>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardHeader className="px-6 pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-[#16324F]">
                  <DollarSign className="size-4 text-[#087E8B]" />
                  <span>{t("revenueTitle")}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 px-6 pt-2 text-xs">
                <div>
                  <p className="text-[#64748B]">{t("collectedMonth")}</p>
                  <p className="mt-1 text-xl font-semibold text-[#087E8B]">
                    <Counter
                      value={revenueMonthNum}
                      prefix="$"
                      decimals={2}
                      immediate
                    />
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">{t("outstanding")}</p>
                  <p className="mt-1 text-xl font-semibold text-[#16324F]">
                    <Counter
                      value={outstandingNum}
                      prefix="$"
                      decimals={2}
                      immediate
                    />
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardHeader className="px-6 pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-[#16324F]">
                  <Receipt className="size-4 text-[#087E8B]" />
                  <span>{t("dailyOpsTitle")}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-3 px-6 pt-2 text-xs">
                <div>
                  <p className="text-[#64748B]">{t("todayAppts")}</p>
                  <p className="mt-1 text-lg font-semibold text-[#16324F]">
                    {summary?.appointments_today ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">{t("seenToday")}</p>
                  <p className="mt-1 text-lg font-semibold text-[#16324F]">
                    {summary?.patients_seen_today ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">{t("waitingQueue")}</p>
                  <p className="mt-1 text-lg font-semibold text-[#087E8B]">
                    {summary?.queue_waiting ?? 0}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
