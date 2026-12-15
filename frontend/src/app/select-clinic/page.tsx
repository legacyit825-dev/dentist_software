"use client"

import { useRouter } from "next/navigation"
import { ArrowRight, Building2, CheckCircle2, MapPin } from "lucide-react"
import { useTranslations } from "next-intl"

import { AuthShell } from "@/components/auth/AuthShell"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { SUPPORTED_ROLES } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"

export default function SelectClinicPage() {
  const t = useTranslations("SelectClinicPage")
  const tAuth = useTranslations("AuthCommon")
  const tShell = useTranslations("DashboardShell")
  const router = useRouter()
  const { session, userClinics, selectClinic, logout } = useAuth()

  async function handleSelect(clinicId: string) {
    await selectClinic(clinicId)
    router.push("/dashboard")
  }

  return (
    <ProtectedRouteGuard allowedRoles={SUPPORTED_ROLES}>
      <AuthShell maxWidthClass="max-w-4xl">
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
                <Building2 className="size-3.5" />
                <span>{t("badge")}</span>
              </div>
              <h1 className="text-2xl font-semibold text-[#16324F]">
                {t("title")}
              </h1>
              <p className="text-sm text-[#64748B]">
                {t("subtitlePrefix")}{" "}
                <strong className="text-[#16324F]">{session?.fullName}</strong>.{" "}
                {t("subtitleSuffix")}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await logout()
                router.push("/login")
              }}
              className="border-[#E2E8F0] bg-white text-sm text-[#16324F]"
            >
              {tAuth("signOut")}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {userClinics.map((clinic) => {
              const membership = session?.memberships.find(
                (m) => m.clinicId === clinic.id
              )
              const isCurrent = session?.activeClinicId === clinic.id

              return (
                <Card
                  key={clinic.id}
                  className={`rounded-xl border bg-white py-5 ring-0 transition-colors ${
                    isCurrent
                      ? "border-[#087E8B]"
                      : "border-[#E2E8F0] hover:border-[#087E8B]/40"
                  }`}
                >
                  <CardContent className="space-y-4 px-6">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                        <Building2 className="size-5" />
                      </div>
                      <div className="flex items-center gap-2">
                        {isCurrent ? (
                          <Badge className="gap-1">
                            <CheckCircle2 className="size-3" />
                            <span>{t("active")}</span>
                          </Badge>
                        ) : null}
                        <Badge variant="outline">
                          {clinic.slug}
                        </Badge>
                      </div>
                    </div>

                    <div>
                      <h2 className="text-lg font-semibold text-[#16324F]">
                        {clinic.name}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                        <MapPin className="size-3.5 text-[#087E8B]" />
                        <span>{clinic.city || t("activeWorkspaceFallback")}</span>
                      </p>
                    </div>

                    {membership ? (
                      <div className="rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs">
                        <span className="text-[#64748B]">{t("workspaceRole")} </span>
                        <span className="font-semibold text-[#16324F]">
                          {tShell(`roles.${membership.role}`)}
                        </span>
                        <span className="text-[#64748B]"> — {membership.title}</span>
                      </div>
                    ) : null}

                    <Button
                      type="button"
                      onClick={() => handleSelect(clinic.id)}
                      className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
                    >
                      <span>{t("openWorkspace")}</span>
                      <ArrowRight className="size-4" />
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </AuthShell>
    </ProtectedRouteGuard>
  )
}
