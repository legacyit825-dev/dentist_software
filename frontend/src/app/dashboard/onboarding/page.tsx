"use client"

import Link from "next/link"
import { ArrowRight, CheckCircle2, Settings, Shield } from "lucide-react"
import { useTranslations } from "next-intl"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"

export default function ClinicOnboardingPage() {
  const t = useTranslations("DashboardPages.onboarding")
  const tCommon = useTranslations("DashboardPages.common")
  const tShell = useTranslations("DashboardShell")
  const { session, activeClinic } = useAuth()
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")
  const roleLabel = session?.activeRole
    ? tShell(`roles.${session.activeRole}`)
    : tShell("roles.CLINIC_ADMIN")

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:manage_settings"
      requireClinicSelection
    >
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
      >
        <div className="space-y-6">
          <Card className="rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/55 py-5 ring-0">
            <CardContent className="flex items-start gap-3 px-6">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#087E8B]" />
              <div>
                <p className="text-sm font-semibold text-[#16324F]">
                  {t("authenticatedAs", {
                    name: session?.fullName ?? "",
                    role: roleLabel,
                  })}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  {t("activeClinic")}{" "}
                  <strong className="text-[#16324F]">{activeClinic?.name}</strong>{" "}
                  (#{activeClinic?.id}).
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <Settings className="size-4 text-[#087E8B]" />
                  <span>{t("modulesTitle")}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-6 text-xs text-[#64748B]">
                <p>
                  • {tShell("nav.patients")} (<code className="font-mono">/dashboard/patients</code>)
                </p>
                <p>
                  • {tShell("nav.treatments")} (<code className="font-mono">/dashboard/treatments</code>)
                </p>
                <p>
                  • {tShell("nav.appointments")} (<code className="font-mono">/dashboard/appointments</code>)
                </p>
                <div className="pt-2">
                  <Link href="/dashboard">
                    <Button className="h-9 bg-[#087E8B] px-4 text-xs text-white hover:bg-[#087E8B]/90">
                      <span>{t("openOverview")}</span>
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <Shield className="size-4 text-[#087E8B]" />
                  <span>{t("rolesTitle")}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 px-6 text-xs leading-relaxed text-[#64748B]">
                <p>
                  <strong className="text-[#16324F]">{tShell("roles.CLINIC_ADMIN")}:</strong>{" "}
                  {tShell("nav.settings")}, {tShell("nav.treatments")}, {tShell("nav.patients")},{" "}
                  {tShell("nav.appointments")}, {tShell("nav.clinical")}, {tShell("nav.reports")}.
                </p>
                <p>
                  <strong className="text-[#16324F]">{tShell("roles.DENTIST")}:</strong>{" "}
                  {tShell("nav.myPatients")}, {tShell("nav.appointments")},{" "}
                  {tShell("nav.clinical")}, {tShell("nav.treatmentPlans")}, {tShell("nav.prescriptions")}.
                </p>
                <p>
                  <strong className="text-[#16324F]">{tShell("roles.RECEPTIONIST")}:</strong>{" "}
                  {tShell("nav.patients")}, {tShell("nav.appointments")}, {tShell("nav.checkIns")},{" "}
                  {tShell("nav.billingPayments")}.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
