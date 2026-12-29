"use client"

import Link from "next/link"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ClipboardList,
  FileText,
  Stethoscope,
  UserCheck,
  Users,
} from "lucide-react"
import { useTranslations } from "next-intl"

import { Counter } from "@/components/animations/Counter"
import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import {
  buildTimelineSeries,
  OverviewSparkline,
} from "@/components/dashboard/OverviewSparkline"
import { EntityAvatar } from "@/components/shared/PhotoAvatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { hasPermission, SUPPORTED_ROLES } from "@/config/roles"
import { useClinicPhotos } from "@/lib/photoStorage"
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type DjangoAppointmentStatus,
} from "@/services/clinicApiService"

export default function ClinicDashboardPage() {
  const t = useTranslations("DashboardPages.overview")
  const tCommon = useTranslations("DashboardPages.common")
  const tShell = useTranslations("DashboardShell")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const role = session?.activeRole
  const { getPatientPhoto } = useClinicPhotos(clinicId)

  const canPatients = hasPermission(role, "patients:read", activeClinic)
  const canAppointments = hasPermission(role, "appointments:read", activeClinic)
  const canAppointmentsWrite = hasPermission(role, "appointments:write", activeClinic)
  const canClinical = hasPermission(role, "clinical:read", activeClinic)
  const canTreatmentPlans = hasPermission(role, "treatment_plans:read", activeClinic)
  const canPrescriptions = hasPermission(role, "prescriptions:read", activeClinic)
  const canManageStaff = hasPermission(role, "clinic:manage_staff", activeClinic)
  const canManageTreatments = hasPermission(role, "treatments:manage", activeClinic)
  const canCheckins = hasPermission(role, "checkins:manage", activeClinic)

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId && canPatients),
  })

  const { data: appointments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "appointments"],
    queryFn: () => clinicApiService.getAppointments(),
    enabled: Boolean(session && clinicId && canAppointments),
  })

  const { data: services = [] } = useQuery({
    queryKey: ["clinic", clinicId, "services"],
    queryFn: () => clinicApiService.getServices(),
    enabled: Boolean(session && clinicId),
  })

  const { data: visits = [] } = useQuery({
    queryKey: ["clinic", clinicId, "visits"],
    queryFn: () => clinicApiService.getVisits(),
    enabled: Boolean(session && clinicId && canClinical),
  })

  const { data: treatments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "treatments"],
    queryFn: () => clinicApiService.getTreatments(),
    enabled: Boolean(session && clinicId && canTreatmentPlans),
  })

  const { data: prescriptions = [] } = useQuery({
    queryKey: ["clinic", clinicId, "prescriptions"],
    queryFn: () => clinicApiService.getPrescriptions(),
    enabled: Boolean(session && clinicId && canPrescriptions),
  })

  const patientMap = new Map(
    patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])
  )
  const serviceMap = new Map(services.map((s) => [s.id, s.name]))

  async function handleTransition(id: number, status: DjangoAppointmentStatus) {
    await clinicApiService.transitionAppointment(id, status)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "appointments"],
    })
  }

  const activeAppointmentsCount = appointments.filter(
    (a) => a.status === "checked_in" || a.status === "in_progress"
  ).length

  const patientSeries = buildTimelineSeries(
    patients.map((p) => p.created_at),
    patients.length
  )
  const appointmentSeries = buildTimelineSeries(
    appointments.map((a) => a.starts_at || a.created_at),
    appointments.length
  )
  const visitSeries = buildTimelineSeries(
    visits.map((v) => v.visit_date || v.created_at),
    visits.length
  )
  const treatmentSeries = buildTimelineSeries(
    treatments.map((tr) => tr.planned_on || tr.created_at),
    treatments.length
  )
  const activeCheckinSeries = buildTimelineSeries(
    appointments
      .filter((a) => a.status === "checked_in" || a.status === "in_progress")
      .map((a) => a.starts_at || a.created_at),
    activeAppointmentsCount
  )
  const serviceSeries = buildTimelineSeries(
    services.map((s) => s.created_at),
    services.length
  )

  const roleLabel = role ? tShell(`roles.${role}`) : tCommon("clinicFallback")
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")

  return (
    <ProtectedRouteGuard allowedRoles={SUPPORTED_ROLES} requireClinicSelection>
      <DashboardShell
        title={`${roleLabel} ${t("titleSuffix")}`}
        subtitle={
          activeClinic
            ? `${activeClinic.name} (${activeClinic.slug})`
            : tShell("activeClinicWorkspace")
        }
        actions={
          canManageStaff ? (
            <Link href="/dashboard/treatments">
              <Button className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90">
                <Stethoscope className="size-4" />
                <span>{t("clinicServicesBtn")}</span>
              </Button>
            </Link>
          ) : canCheckins ? (
            <Link href="/dashboard/check-ins">
              <Button className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90">
                <UserCheck className="size-4" />
                <span>{t("openCheckInsBtn")}</span>
              </Button>
            </Link>
          ) : null
        }
      >
        <div className="space-y-6">
          {/* Role-Aware Summary Cards */}
          <StaggerGroup
            immediate
            stagger={0.06}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {canPatients ? (
              <Link
                href="/dashboard/patients"
                className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-[#087E8B]"
              >
                <InteractiveCard tilt={false} className="h-full">
                  <Card className="flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white pt-5 pb-0 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                    <CardContent className="px-5 pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            data-card-icon
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]"
                          >
                            <Users className="size-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-[#64748B]">
                              {role === "DENTIST"
                                ? t("clinicPatients")
                                : t("registeredPatients")}
                            </p>
                            <div className="mt-1 flex items-baseline gap-2">
                              <p className="text-2xl font-semibold text-[#16324F]">
                                <Counter value={patients.length} immediate />
                              </p>
                              <span className="truncate text-[11px] font-medium text-[#087E8B]">
                                {t("scopedTo", { name: clinicName })}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="size-4 shrink-0 text-[#64748B]/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#087E8B]" />
                      </div>
                    </CardContent>
                    <OverviewSparkline
                      data={patientSeries}
                      label={
                        role === "DENTIST"
                          ? t("clinicPatients")
                          : t("registeredPatients")
                      }
                    />
                  </Card>
                </InteractiveCard>
              </Link>
            ) : null}

            {canAppointments ? (
              <Link
                href="/dashboard/appointments"
                className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-[#087E8B]"
              >
                <InteractiveCard tilt={false} className="h-full">
                  <Card className="flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white pt-5 pb-0 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                    <CardContent className="px-5 pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            data-card-icon
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]"
                          >
                            <Calendar className="size-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-[#64748B]">
                              {t("appointments")}
                            </p>
                            <div className="mt-1 flex items-baseline gap-2">
                              <p className="text-2xl font-semibold text-[#16324F]">
                                <Counter value={appointments.length} immediate />
                              </p>
                              <span className="truncate text-[11px] font-medium text-[#087E8B]">
                                {t("activeInClinic", {
                                  count: activeAppointmentsCount,
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="size-4 shrink-0 text-[#64748B]/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#087E8B]" />
                      </div>
                    </CardContent>
                    <OverviewSparkline
                      data={appointmentSeries}
                      label={t("appointments")}
                    />
                  </Card>
                </InteractiveCard>
              </Link>
            ) : null}

            {canClinical ? (
              <Link
                href="/dashboard/clinical"
                className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-[#087E8B]"
              >
                <InteractiveCard tilt={false} className="h-full">
                  <Card className="flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white pt-5 pb-0 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                    <CardContent className="px-5 pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            data-card-icon
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]"
                          >
                            <FileText className="size-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-[#64748B]">
                              {t("clinicalVisits")}
                            </p>
                            <div className="mt-1 flex items-baseline gap-2">
                              <p className="text-2xl font-semibold text-[#16324F]">
                                <Counter value={visits.length} immediate />
                              </p>
                              <span className="truncate text-[11px] font-medium text-[#64748B]">
                                {canPrescriptions
                                  ? t("prescriptionsCount", {
                                      count: prescriptions.length,
                                    })
                                  : t("clinicalEntries")}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="size-4 shrink-0 text-[#64748B]/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#087E8B]" />
                      </div>
                    </CardContent>
                    <OverviewSparkline
                      data={visitSeries}
                      label={t("clinicalVisits")}
                    />
                  </Card>
                </InteractiveCard>
              </Link>
            ) : null}

            {canTreatmentPlans ? (
              <Link
                href="/dashboard/treatment-plans"
                className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-[#087E8B]"
              >
                <InteractiveCard tilt={false} className="h-full">
                  <Card className="flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white pt-5 pb-0 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                    <CardContent className="px-5 pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            data-card-icon
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]"
                          >
                            <ClipboardList className="size-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-[#64748B]">
                              {t("treatmentPlans")}
                            </p>
                            <div className="mt-1 flex items-baseline gap-2">
                              <p className="text-2xl font-semibold text-[#16324F]">
                                <Counter value={treatments.length} immediate />
                              </p>
                              <span className="truncate text-[11px] font-medium text-[#087E8B]">
                                {t("activeCount", {
                                  count: treatments.filter(
                                    (tr) =>
                                      tr.status !== "completed" &&
                                      tr.status !== "cancelled"
                                  ).length,
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="size-4 shrink-0 text-[#64748B]/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#087E8B]" />
                      </div>
                    </CardContent>
                    <OverviewSparkline
                      data={treatmentSeries}
                      label={t("treatmentPlans")}
                    />
                  </Card>
                </InteractiveCard>
              </Link>
            ) : null}

            {canCheckins && !canClinical ? (
              <Link
                href="/dashboard/check-ins"
                className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-[#087E8B]"
              >
                <InteractiveCard tilt={false} className="h-full">
                  <Card className="flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white pt-5 pb-0 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                    <CardContent className="px-5 pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            data-card-icon
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]"
                          >
                            <UserCheck className="size-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-[#64748B]">
                              {tShell("nav.checkIns")}
                            </p>
                            <div className="mt-1 flex items-baseline gap-2">
                              <p className="text-2xl font-semibold text-[#16324F]">
                                <Counter
                                  value={activeAppointmentsCount}
                                  immediate
                                />
                              </p>
                              <span className="truncate text-[11px] font-medium text-[#087E8B]">
                                {t("openCheckInsBtn")}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="size-4 shrink-0 text-[#64748B]/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#087E8B]" />
                      </div>
                    </CardContent>
                    <OverviewSparkline
                      data={activeCheckinSeries}
                      label={tShell("nav.checkIns")}
                    />
                  </Card>
                </InteractiveCard>
              </Link>
            ) : null}

            {!canClinical ? (
              <Link
                href={
                  canManageTreatments
                    ? "/dashboard/treatments"
                    : "/dashboard/appointments"
                }
                className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-[#087E8B]"
              >
                <InteractiveCard tilt={false} className="h-full">
                  <Card className="flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white pt-5 pb-0 ring-0 transition-colors hover:border-[#087E8B]/40 hover:shadow-xs">
                    <CardContent className="px-5 pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            data-card-icon
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]"
                          >
                            <Stethoscope className="size-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-[#64748B]">
                              {t("clinicServices")}
                            </p>
                            <div className="mt-1 flex items-baseline gap-2">
                              <p className="text-2xl font-semibold text-[#16324F]">
                                <Counter value={services.length} immediate />
                              </p>
                              <span className="truncate text-[11px] font-medium text-[#64748B]">
                                {t("activeCatalog")}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="size-4 shrink-0 text-[#64748B]/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#087E8B]" />
                      </div>
                    </CardContent>
                    <OverviewSparkline
                      data={serviceSeries}
                      label={t("clinicServices")}
                    />
                  </Card>
                </InteractiveCard>
              </Link>
            ) : null}
          </StaggerGroup>

          {/* Appointments Schedule */}
          {canAppointments ? (
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="flex flex-row items-center justify-between px-6 pb-3">
                <CardTitle className="text-base font-semibold text-[#16324F]">
                  {t("clinicSchedule", { name: clinicName })}
                </CardTitle>
                <Link
                  href="/dashboard/appointments"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#087E8B] hover:underline"
                >
                  <span>{t("viewAllAppointments")}</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="overflow-x-auto px-6">
                {appointments.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    {t("noAppointments", { name: clinicName })}
                  </p>
                ) : (
                  <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                        <th className="py-2.5 pr-4">{t("startsAt")}</th>
                        <th className="py-2.5 pr-4">{tCommon("patient")}</th>
                        <th className="py-2.5 pr-4">{t("serviceReason")}</th>
                        <th className="py-2.5 pr-4">{t("dentistId")}</th>
                        <th className="py-2.5 pr-4">{tCommon("status")}</th>
                        {canAppointmentsWrite ? (
                          <th className="py-2.5 text-right">{t("workflow")}</th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {appointments.map((appt) => (
                        <tr key={appt.id}>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-[#16324F]">
                              {new Date(appt.starts_at).toLocaleString()}
                            </p>
                            <p className="text-xs capitalize text-[#64748B]">
                              {appt.type}
                            </p>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2.5">
                              <EntityAvatar
                                src={getPatientPhoto(appt.patient)}
                                name={
                                  patientMap.get(appt.patient) ??
                                  `${tCommon("patient")} #${appt.patient}`
                                }
                                size="sm"
                              />
                              <span className="font-medium text-[#16324F]">
                                {patientMap.get(appt.patient) ??
                                  `${tCommon("patient")} #${appt.patient}`}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-[#64748B]">
                            {(appt.service && serviceMap.get(appt.service)) ||
                              appt.reason ||
                              t("consultation")}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-[#64748B]">
                            #{appt.dentist}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge
                              variant={
                                appt.status === "completed" ? "default" : "outline"
                              }
                            >
                              {appt.status}
                            </Badge>
                          </td>
                          {canAppointmentsWrite ? (
                            <td className="py-3 text-right">
                              {appt.status === "booked" ||
                              appt.status === "confirmed" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() =>
                                    void handleTransition(appt.id, "checked_in")
                                  }
                                  className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                                >
                                  {t("checkIn")}
                                </Button>
                              ) : appt.status === "checked_in" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() =>
                                    void handleTransition(appt.id, "in_progress")
                                  }
                                  className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                                >
                                  {t("startChair")}
                                </Button>
                              ) : appt.status === "in_progress" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() =>
                                    void handleTransition(appt.id, "completed")
                                  }
                                  className="h-8 border-[#E2E8F0] text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                                >
                                  {t("complete")}
                                </Button>
                              ) : (
                                <span className="text-xs text-[#64748B]">—</span>
                              )}
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
