"use client"

import Link from "next/link"
import { ArrowRight, CheckCircle2, Settings, Shield } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"

export default function ClinicOnboardingPage() {
  const { session, activeClinic } = useAuth()

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:manage_settings"
      requireClinicSelection
    >
      <DashboardShell
        title="Clinic Onboarding"
        subtitle={`Workspace readiness checklist for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          <Card className="rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/55 py-5 ring-0">
            <CardContent className="flex items-start gap-3 px-6">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#087E8B]" />
              <div>
                <p className="text-sm font-semibold text-[#16324F]">
                  Authenticated as {session?.fullName} ({session?.backendRole?.name ?? session?.activeRole})
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  Active Django Clinic:{" "}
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
                  <span>Ready Modules Connected to Django</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-6 text-xs text-[#64748B]">
                <p>
                  • Register patients &amp; medical histories (<code className="font-mono">/dashboard/patients</code>)
                </p>
                <p>
                  • Configure services &amp; fees (<code className="font-mono">/dashboard/treatments</code>)
                </p>
                <p>
                  • Book appointments &amp; queue (<code className="font-mono">/dashboard/appointments</code>)
                </p>
                <div className="pt-2">
                  <Link href="/dashboard">
                    <Button className="h-9 bg-[#087E8B] px-4 text-xs text-white hover:bg-[#087E8B]/90">
                      <span>Open Clinic Overview</span>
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
                  <span>Three-Role Clinic Architecture</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 px-6 text-xs leading-relaxed text-[#64748B]">
                <p>
                  <strong className="text-[#16324F]">clinic-admin:</strong> Clinic
                  settings, services, patients, appointments, clinical records, reports.
                </p>
                <p>
                  <strong className="text-[#16324F]">dentist:</strong> Patients,
                  appointments, dental records, treatment plans, prescriptions.
                </p>
                <p>
                  <strong className="text-[#16324F]">receptionist:</strong> Patients,
                  appointments, front-desk check-ins, and billing when permitted.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
