"use client"

import { useQuery } from "@tanstack/react-query"
import { Calendar, ClipboardList, Info, Stethoscope, Users } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"

export default function ClinicReportsPage() {
  const { session, activeClinic } = useAuth()
  const clinicId = activeClinic?.id ?? ""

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

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:view_reports"
      requireClinicSelection
    >
      <DashboardShell
        title="Clinic Reports & Analytics"
        subtitle={`Live clinical operational counts for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="flex items-center justify-between px-6">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Patients</p>
                  <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                    {patients.length}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {patients.filter((p) => p.is_active).length} active
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                  <Users className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="flex items-center justify-between px-6">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Appointments</p>
                  <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                    {appointments.length}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {completedAppts} completed · {cancelledAppts} cancelled
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                  <Calendar className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="flex items-center justify-between px-6">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Treatments</p>
                  <p className="mt-1 text-2xl font-semibold text-[#087E8B]">
                    {treatments.length}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {completedTreatments} completed
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                  <ClipboardList className="size-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="flex items-center justify-between px-6">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Catalog Services</p>
                  <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                    {services.length}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {services.filter((s) => s.is_active).length} active
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                  <Stethoscope className="size-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/50 py-5 ring-0">
            <CardHeader className="px-6 pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-[#16324F]">
                <Info className="size-4 text-[#087E8B]" />
                <span>Aggregated Revenue &amp; Dashboard Endpoint Pending</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 text-xs leading-relaxed text-[#64748B]">
              Counts above are queried live from Django{" "}
              <code className="font-mono">/v1/patients/</code>,{" "}
              <code className="font-mono">/v1/appointments/</code>,{" "}
              <code className="font-mono">/v1/treatments/</code>, and{" "}
              <code className="font-mono">/v1/services/</code>. Financial/revenue
              rollups require endpoints under{" "}
              <code className="font-mono">/v1/billing/</code> and{" "}
              <code className="font-mono">/v1/dashboard/</code>.
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
