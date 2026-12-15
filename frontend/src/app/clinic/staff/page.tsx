"use client"

import { useState, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Mail, Plus, UserCog, Users, XCircle } from "lucide-react"
import { useTranslations } from "next-intl"

import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"

export default function ClinicStaffManagementPage() {
  const t = useTranslations("DashboardPages.staff")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")

  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteName, setInviteName] = useState("")
  const [inviteRoleId, setInviteRoleId] = useState<string>("")
  const [formFeedback, setFormFeedback] = useState("")
  const [formError, setFormError] = useState("")

  const { data: staffList = [], isLoading: staffLoading } = useQuery({
    queryKey: ["clinic", clinicId, "staff"],
    queryFn: () => clinicApiService.getStaff(),
    enabled: Boolean(session && clinicId),
  })

  const { data: roles = [] } = useQuery({
    queryKey: ["clinic", clinicId, "roles"],
    queryFn: () => clinicApiService.getRoles(),
    enabled: Boolean(session && clinicId),
  })

  const { data: invitations = [] } = useQuery({
    queryKey: ["clinic", clinicId, "invitations"],
    queryFn: () => clinicApiService.getInvitations(),
    enabled: Boolean(session && clinicId),
  })

  const invitableRoles = roles.filter(
    (r) => r.slug === "dentist" || r.slug === "receptionist"
  )
  const roleMap = new Map(roles.map((r) => [r.id, r]))

  const inviteMutation = useMutation({
    mutationFn: clinicApiService.createInvitation,
    onSuccess: async (created) => {
      setInviteEmail("")
      setInviteName("")
      setFormError("")
      setFormFeedback(
        t("inviteSuccess", { email: created.email, token: created.token })
      )
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "invitations"],
      })
    },
    onError: (err) => {
      setFormFeedback("")
      setFormError(
        err instanceof Error ? err.message : "Failed to send staff invitation."
      )
    },
  })

  const revokeMutation = useMutation({
    mutationFn: clinicApiService.revokeInvitation,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "invitations"],
      })
    },
  })

  const toggleStaffMutation = useMutation({
    mutationFn: ({ id, nextActive }: { id: number; nextActive: boolean }) =>
      clinicApiService.toggleStaffActive(id, nextActive),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "staff"],
      })
    },
  })

  async function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inviteMutation.isPending) return
    const selectedRoleId = Number(inviteRoleId || invitableRoles[0]?.id || 0)
    if (!inviteEmail.trim() || !selectedRoleId) {
      setFormError(t("errInviteFields"))
      return
    }
    setFormError("")
    await inviteMutation.mutateAsync({
      email: inviteEmail.trim(),
      name: inviteName.trim() || undefined,
      role: selectedRoleId,
    })
  }

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:manage_staff"
      requireClinicSelection
    >
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
      >
        <div className="space-y-6">
          {/* Staff Directory */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <Users className="size-4 text-[#087E8B]" />
                <span>{t("directoryTitle", { count: staffList.length })}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {staffLoading ? (
                <p className="text-sm text-[#64748B]">{t("loading")}</p>
              ) : staffList.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  {t("empty")}
                </p>
              ) : (
                <StaggerGroup
                  immediate
                  stagger={0.05}
                  className="divide-y divide-[#E2E8F0]"
                >
                  {staffList.map((member) => {
                    const roleObj = roleMap.get(member.role)
                    const isSelf = String(member.id) === session?.userId
                    return (
                      <div
                        key={member.id}
                        className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#16324F]">
                              {member.name}
                            </p>
                            <Badge variant="outline">
                              {roleObj?.name ?? `Role #${member.role}`}
                            </Badge>
                            <Badge variant={member.is_active ? "default" : "secondary"}>
                              {member.is_active
                                ? tCommon("active")
                                : tCommon("inactive")}
                            </Badge>
                            {isSelf ? (
                              <span className="text-[11px] font-medium text-[#087E8B]">
                                {tCommon("you")}
                              </span>
                            ) : null}
                          </div>
                          <p className="font-mono text-xs text-[#64748B]">
                            {member.email}
                            {member.specialization
                              ? ` · ${member.specialization}`
                              : ""}
                          </p>
                        </div>

                        {!isSelf ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={toggleStaffMutation.isPending}
                            onClick={() =>
                              void toggleStaffMutation.mutateAsync({
                                id: member.id,
                                nextActive: !member.is_active,
                              })
                            }
                            className="h-8 border-[#E2E8F0] bg-white text-xs text-[#16324F]"
                          >
                            {member.is_active ? t("deactivate") : t("activate")}
                          </Button>
                        ) : null}
                      </div>
                    )
                  })}
                </StaggerGroup>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Invite Form */}
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 lg:col-span-5">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <UserCog className="size-4 text-[#087E8B]" />
                  <span>{t("inviteTitle")}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6">
                <form onSubmit={handleInviteSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="invite-email" className="text-[#16324F]">
                      {t("inviteEmail")}
                    </Label>
                    <Input
                      id="invite-email"
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="dentist.new@clinic.com"
                      className="h-9 border-[#E2E8F0] bg-white"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="invite-name" className="text-[#16324F]">
                      {t("inviteName")}
                    </Label>
                    <Input
                      id="invite-name"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder="Dr. Alex Rivera"
                      className="h-9 border-[#E2E8F0] bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="invite-role" className="text-[#16324F]">
                      {t("inviteRole")}
                    </Label>
                    <select
                      id="invite-role"
                      value={inviteRoleId || String(invitableRoles[0]?.id ?? "")}
                      onChange={(e) => setInviteRoleId(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                    >
                      {invitableRoles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {formError ? (
                    <p
                      role="alert"
                      className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs text-[#16324F]"
                    >
                      {formError}
                    </p>
                  ) : null}

                  {formFeedback ? (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs text-[#16324F]"
                    >
                      <SuccessCheckmark className="mt-0.5" />
                      <span className="break-all">{formFeedback}</span>
                    </div>
                  ) : null}

                  <Button
                    type="submit"
                    disabled={inviteMutation.isPending || invitableRoles.length === 0}
                    className="h-9 w-full bg-[#087E8B] text-xs text-white hover:bg-[#087E8B]/90"
                  >
                    <Plus className="size-3.5" />
                    <span>
                      {inviteMutation.isPending
                        ? t("sendingInvite")
                        : t("createInvite")}
                    </span>
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Invitations List */}
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 lg:col-span-7">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <Mail className="size-4 text-[#087E8B]" />
                  <span>{t("invitationsTitle", { count: invitations.length })}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6">
                {invitations.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    {t("emptyInvites")}
                  </p>
                ) : (
                  <div className="divide-y divide-[#E2E8F0]">
                    {invitations.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-semibold text-[#16324F]">
                            {inv.email}
                            {inv.name ? ` · ${inv.name}` : ""}
                          </p>
                          <p className="text-[#64748B]">
                            Role: {roleMap.get(inv.role)?.name ?? `#${inv.role}`} · Status:{" "}
                            <span className="font-medium text-[#087E8B]">
                              {inv.status}
                            </span>
                          </p>
                        </div>
                        {inv.status === "pending" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={revokeMutation.isPending}
                            onClick={() => void revokeMutation.mutateAsync(inv.id)}
                            className="h-8 border-[#E2E8F0] text-xs text-[#16324F]"
                          >
                            <XCircle className="size-3.5" />
                            <span>{t("revoke")}</span>
                          </Button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
