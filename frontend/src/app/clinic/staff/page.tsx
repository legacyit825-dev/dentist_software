"use client"

import { useState, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Camera,
  Check,
  Copy,
  Mail,
  Plus,
  Send,
  UserCog,
  Users,
  XCircle,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import {
  EntityAvatar,
  PhotoUploadField,
} from "@/components/shared/PhotoAvatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  resolveProfilePictureUrl,
  setStaffPhotoByEmail,
  useClinicPhotos,
} from "@/lib/photoStorage"
import { authKeys } from "@/services/authService"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"
import { invitationEmailService } from "@/services/invitationEmailService"

export default function ClinicStaffManagementPage() {
  const locale = useLocale()
  const t = useTranslations("DashboardPages.staff")
  const tPhotos = useTranslations("DashboardPages.photos")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")
  const { getStaffPhoto } = useClinicPhotos(clinicId)

  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteName, setInviteName] = useState("")
  const [inviteRoleId, setInviteRoleId] = useState<string>("")
  const [invitePhoto, setInvitePhoto] = useState<string | null>(null)
  const [staffPhotoTarget, setStaffPhotoTarget] = useState<{
    id: number | null
    name: string
    email: string
  } | null>(null)
  const [staffPhotoValue, setStaffPhotoValue] = useState<string | null>(null)
  const [formFeedback, setFormFeedback] = useState("")
  const [formError, setFormError] = useState("")
  const [inviteActionFeedback, setInviteActionFeedback] = useState("")
  const [resendingId, setResendingId] = useState<number | null>(null)
  const [copiedId, setCopiedId] = useState<number | null>(null)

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

  const { data: smtpStatus } = useQuery({
    queryKey: ["invitations", "gmail-smtp-status"],
    queryFn: () => invitationEmailService.getSmtpStatus(),
    enabled: Boolean(session && clinicId),
  })

  const invitableRoles = roles.filter(
    (r) => r.slug === "dentist" || r.slug === "receptionist"
  )
  const roleMap = new Map(roles.map((r) => [r.id, r]))

  const inviteMutation = useMutation({
    mutationFn: async (input: { email: string; name?: string; role: number }) => {
      const created = await clinicApiService.createInvitation(input)
      const roleName = roleMap.get(created.role)?.name ?? "Staff"
      const emailResult = await invitationEmailService.sendViaGmail({
        email: created.email,
        name: created.name,
        roleName,
        token: created.token,
        expiresAt: created.expires_at,
        locale,
      })
      return { created, emailResult }
    },
    onSuccess: async ({ created, emailResult }) => {
      if (invitePhoto && clinicId) {
        setStaffPhotoByEmail(clinicId, created.email, invitePhoto)
      }
      setInviteEmail("")
      setInviteName("")
      setInvitePhoto(null)
      setFormError("")
      if (emailResult.sent) {
        setFormFeedback(t("inviteGmailSent", { email: created.email }))
      } else if (!emailResult.configured) {
        setFormFeedback(
          t("inviteGmailUnconfigured", {
            email: created.email,
            token: created.token,
          })
        )
      } else {
        setFormFeedback("")
        setFormError(
          t("inviteGmailError", {
            email: created.email,
            error: emailResult.error ?? t("errInviteFailed"),
          })
        )
      }
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "invitations"],
      })
    },
    onError: (err) => {
      setFormFeedback("")
      setFormError(err instanceof Error ? err.message : t("errInviteFailed"))
    },
  })

  const resendMutation = useMutation({
    mutationFn: async (invitationId: number) => {
      setResendingId(invitationId)
      const refreshed = await clinicApiService.resendInvitation(invitationId)
      const roleName = roleMap.get(refreshed.role)?.name ?? "Staff"
      const emailResult = await invitationEmailService.sendViaGmail({
        email: refreshed.email,
        name: refreshed.name,
        roleName,
        token: refreshed.token,
        expiresAt: refreshed.expires_at,
        locale,
      })
      return { refreshed, emailResult }
    },
    onSuccess: async ({ refreshed, emailResult }) => {
      setFormError("")
      if (emailResult.sent) {
        setInviteActionFeedback(
          t("resendGmailSent", { email: refreshed.email })
        )
      } else if (!emailResult.configured) {
        setInviteActionFeedback(
          t("resendGmailUnconfigured", { email: refreshed.email })
        )
      } else {
        setInviteActionFeedback(
          t("resendGmailError", {
            email: refreshed.email,
            error: emailResult.error ?? t("errInviteFailed"),
          })
        )
      }
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "invitations"],
      })
    },
    onError: (err) => {
      setInviteActionFeedback(
        err instanceof Error ? err.message : t("errInviteFailed")
      )
    },
    onSettled: () => {
      setResendingId(null)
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

  const staffPhotoMutation = useMutation({
    mutationFn: ({ id, file }: { id: number; file: File | null }) =>
      clinicApiService.updateStaffProfilePicture(id, file),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "staff"],
      })
      if (String(updated.id) === session?.userId) {
        await queryClient.invalidateQueries({ queryKey: authKeys.me() })
      }
      setStaffPhotoValue(resolveProfilePictureUrl(updated.profile_picture))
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
    setFormFeedback("")
    await inviteMutation.mutateAsync({
      email: inviteEmail.trim(),
      name: inviteName.trim() || undefined,
      role: selectedRoleId,
    })
  }

  async function handleCopyInviteLink(id: number, token: string) {
    const url = `${window.location.origin}/activate-account?token=${encodeURIComponent(token)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(id)
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current))
      }, 2000)
    } catch {
      // Clipboard API unavailable in restricted contexts.
    }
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
                <p className="text-sm text-[#64748B]">{t("empty")}</p>
              ) : (
                <StaggerGroup
                  immediate
                  stagger={0.05}
                  className="divide-y divide-[#E2E8F0]"
                >
                  {staffList.map((member) => {
                    const roleObj = roleMap.get(member.role)
                    const isSelf = String(member.id) === session?.userId
                    const staffPhoto =
                      resolveProfilePictureUrl(member.profile_picture) ??
                      getStaffPhoto(null, member.email)
                    return (
                      <div
                        key={member.id}
                        className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          <EntityAvatar
                            src={staffPhoto}
                            name={member.name}
                            size="md"
                          />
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
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setStaffPhotoTarget({
                                id: member.id,
                                name: member.name,
                                email: member.email,
                              })
                              setStaffPhotoValue(staffPhoto)
                            }}
                            className="h-8 border-[#E2E8F0] bg-white text-xs text-[#16324F]"
                          >
                            <Camera className="size-3.5 text-[#087E8B]" />
                            <span>
                              {staffPhoto
                                ? tPhotos("changePhoto")
                                : tPhotos("addPhotoBtn")}
                            </span>
                          </Button>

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
              <CardHeader className="space-y-2 px-6 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                    <UserCog className="size-4 text-[#087E8B]" />
                    <span>{t("inviteTitle")}</span>
                  </CardTitle>
                  {smtpStatus ? (
                    smtpStatus.configured ? (
                      <Badge className="text-[11px]">
                        {t("gmailReadyBadge", {
                          sender: smtpStatus.senderEmail ?? "Gmail",
                        })}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[11px] text-[#64748B]">
                        {t("gmailSetupBadge")}
                      </Badge>
                    )
                  ) : null}
                </div>
                {smtpStatus && !smtpStatus.configured ? (
                  <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px] leading-relaxed text-[#64748B]">
                    {t("gmailSetupHint")}
                  </p>
                ) : null}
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

                  <PhotoUploadField
                    value={invitePhoto}
                    name={inviteName.trim() || inviteEmail.trim() || "Staff"}
                    label={tPhotos("staffPhotoLabel")}
                    uploadLabel={tPhotos("uploadPhoto")}
                    changeLabel={tPhotos("changePhoto")}
                    removeLabel={tPhotos("removePhoto")}
                    hint={tPhotos("photoHint")}
                    invalidTypeError={tPhotos("errInvalidType")}
                    fileTooLargeError={tPhotos("errTooLarge")}
                    onChange={setInvitePhoto}
                  />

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
              <CardContent className="space-y-3 px-6">
                {inviteActionFeedback ? (
                  <p
                    role="status"
                    className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs text-[#16324F]"
                  >
                    {inviteActionFeedback}
                  </p>
                ) : null}

                {invitations.length === 0 ? (
                  <p className="text-sm text-[#64748B]">{t("emptyInvites")}</p>
                ) : (
                  <div className="divide-y divide-[#E2E8F0]">
                    {invitations.map((inv) => {
                      const isResendingThis =
                        resendMutation.isPending && resendingId === inv.id
                      const isCopied = copiedId === inv.id
                      const inviteAvatar = getStaffPhoto(null, inv.email)
                      return (
                        <div
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <EntityAvatar
                              src={inviteAvatar}
                              name={inv.name || inv.email}
                              size="sm"
                            />
                            <div className="space-y-0.5">
                              <p className="font-semibold text-[#16324F]">
                                {inv.email}
                                {inv.name ? ` · ${inv.name}` : ""}
                              </p>
                              <p className="text-[#64748B]">
                                {t("rolePrefix")}{" "}
                                {roleMap.get(inv.role)?.name ?? `#${inv.role}`} ·{" "}
                                {tCommon("status")}:{" "}
                                <span className="font-medium text-[#087E8B]">
                                  {inv.status}
                                </span>
                                {inv.expires_at
                                  ? ` · ${t("expiresLabel", {
                                      date: new Date(inv.expires_at).toLocaleDateString(),
                                    })}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          {inv.status === "pending" ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setStaffPhotoTarget({
                                    id: null,
                                    name: inv.name || inv.email,
                                    email: inv.email,
                                  })
                                  setStaffPhotoValue(inviteAvatar)
                                }}
                                className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                              >
                                <Camera className="size-3.5 text-[#087E8B]" />
                                <span>
                                  {inviteAvatar
                                    ? tPhotos("updatePhotoBtn")
                                    : tPhotos("addPhotoBtn")}
                                </span>
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  void handleCopyInviteLink(inv.id, inv.token)
                                }
                                className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                              >
                                {isCopied ? (
                                  <Check className="size-3.5 text-[#087E8B]" />
                                ) : (
                                  <Copy className="size-3.5 text-[#087E8B]" />
                                )}
                                <span>
                                  {isCopied ? t("copiedLink") : t("copyLink")}
                                </span>
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isResendingThis}
                                onClick={() => void resendMutation.mutateAsync(inv.id)}
                                className="h-8 border-[#087E8B]/40 px-2.5 text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                              >
                                <Send className="size-3.5" />
                                <span>
                                  {isResendingThis
                                    ? t("resending")
                                    : t("resendGmail")}
                                </span>
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={revokeMutation.isPending}
                                onClick={() => void revokeMutation.mutateAsync(inv.id)}
                                className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#64748B]"
                              >
                                <XCircle className="size-3.5" />
                                <span>{t("revoke")}</span>
                              </Button>
                            </div>
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Staff Photo Dialog */}
        <Dialog
          open={Boolean(staffPhotoTarget)}
          onOpenChange={(open) => !open && setStaffPhotoTarget(null)}
        >
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {tPhotos("editStaffPhotoTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {staffPhotoTarget?.name} · {staffPhotoTarget?.email}
              </DialogDescription>
            </DialogHeader>

            {staffPhotoTarget ? (
              <div className="space-y-4 pt-1">
                {staffPhotoTarget.id !== null ? (
                  <PhotoUploadField
                    value={staffPhotoValue}
                    name={staffPhotoTarget.name}
                    label={tPhotos("staffPhotoLabel")}
                    uploadLabel={tPhotos("uploadPhoto")}
                    changeLabel={tPhotos("changePhoto")}
                    removeLabel={tPhotos("removePhoto")}
                    hint={tPhotos("photoHint")}
                    invalidTypeError={tPhotos("errInvalidType")}
                    fileTooLargeError={tPhotos("errTooLarge")}
                    busy={staffPhotoMutation.isPending}
                    onFileSelect={async (file) => {
                      if (staffPhotoTarget.id === null) return
                      await staffPhotoMutation.mutateAsync({
                        id: staffPhotoTarget.id,
                        file,
                      })
                    }}
                  />
                ) : (
                  <PhotoUploadField
                    value={staffPhotoValue}
                    name={staffPhotoTarget.name}
                    label={tPhotos("staffPhotoLabel")}
                    uploadLabel={tPhotos("uploadPhoto")}
                    changeLabel={tPhotos("changePhoto")}
                    removeLabel={tPhotos("removePhoto")}
                    hint={tPhotos("photoHint")}
                    invalidTypeError={tPhotos("errInvalidType")}
                    fileTooLargeError={tPhotos("errTooLarge")}
                    onChange={(next) => {
                      setStaffPhotoValue(next)
                      setStaffPhotoByEmail(
                        clinicId,
                        staffPhotoTarget.email,
                        next
                      )
                    }}
                  />
                )}
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStaffPhotoTarget(null)}
                  >
                    {tCommon("cancel")}
                  </Button>
                </div>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
