"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, KeyRound, User } from "lucide-react"
import { useTranslations } from "next-intl"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { PhotoUploadField } from "@/components/shared/PhotoAvatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SUPPORTED_ROLES } from "@/config/roles"
import { useChangePassword, useUpdateProfile } from "@/hooks/auth"
import { ApiRequestError } from "@/lib/apiClient"
import { useAuth } from "@/providers/AuthProvider"

export default function AccountSecurityPage() {
  const t = useTranslations("DashboardPages.account")
  const tPhotos = useTranslations("DashboardPages.photos")
  const tCommon = useTranslations("DashboardPages.common")
  const tAuth = useTranslations("AuthCommon")
  const router = useRouter()
  const { session, activeClinic } = useAuth()
  const updateProfileMutation = useUpdateProfile()
  const changePasswordMutation = useChangePassword()

  const [fullName, setFullName] = useState(session?.fullName ?? "")
  const [phone, setPhone] = useState(session?.phone ?? "")
  const [specialization, setSpecialization] = useState(session?.specialization ?? "")
  const [licenseNumber, setLicenseNumber] = useState(session?.licenseNumber ?? "")
  const [profileNotice, setProfileNotice] = useState("")

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPasswords, setShowPasswords] = useState(false)
  const [passwordValidationError, setPasswordValidationError] = useState("")

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (updateProfileMutation.isPending) return
    setProfileNotice("")
    await updateProfileMutation.mutateAsync({
      name: fullName.trim(),
      phone: phone.trim(),
      specialization: specialization.trim(),
      license_number: licenseNumber.trim(),
    })
    setProfileNotice(t("profileUpdated"))
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (changePasswordMutation.isPending) return

    if (!currentPassword || !newPassword) {
      setPasswordValidationError(t("errMissingPasswords"))
      return
    }
    if (newPassword.length < 8) {
      setPasswordValidationError(t("errMinChars"))
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordValidationError(t("errMismatch"))
      return
    }

    setPasswordValidationError("")
    try {
      await changePasswordMutation.mutateAsync({
        current_password: currentPassword,
        new_password: newPassword,
      })
      router.push("/login?message=password-changed")
    } catch {
      // Displayed via changePasswordMutation.error below.
    }
  }

  const profileError =
    updateProfileMutation.error instanceof Error
      ? updateProfileMutation.error.message
      : ""

  const passwordApiError =
    changePasswordMutation.error instanceof ApiRequestError
      ? changePasswordMutation.error
      : changePasswordMutation.error instanceof Error
        ? new ApiRequestError(changePasswordMutation.error.message, 0)
        : null

  const currentPasswordError = passwordApiError?.fieldErrors?.current_password?.[0]
  const newPasswordError = passwordApiError?.fieldErrors?.new_password?.[0]
  const passwordErrorMessage =
    passwordValidationError || passwordApiError?.message || ""

  return (
    <ProtectedRouteGuard allowedRoles={SUPPORTED_ROLES} requireClinicSelection>
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { email: session?.email ?? "" })}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Profile Card */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <User className="size-4 text-[#087E8B]" />
                  <span>{t("personalProfile")}</span>
                </CardTitle>
                {activeClinic ? (
                  <Badge variant="outline">{activeClinic.name}</Badge>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="px-6">
              {profileNotice ? (
                <p
                  className="mb-4 rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                  role="status"
                >
                  {profileNotice}
                </p>
              ) : null}
              {profileError ? (
                <p
                  className="mb-4 rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                  role="alert"
                >
                  {profileError}
                </p>
              ) : null}

              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <PhotoUploadField
                  value={session?.profilePictureUrl ?? null}
                  name={fullName.trim() || session?.fullName || "User"}
                  label={tPhotos("profilePhotoLabel")}
                  uploadLabel={tPhotos("uploadPhoto")}
                  changeLabel={tPhotos("changePhoto")}
                  removeLabel={tPhotos("removePhoto")}
                  hint={tPhotos("photoHint")}
                  invalidTypeError={tPhotos("errInvalidType")}
                  fileTooLargeError={tPhotos("errTooLarge")}
                  busy={updateProfileMutation.isPending}
                  onFileSelect={async (file) => {
                    setProfileNotice("")
                    await updateProfileMutation.mutateAsync({
                      profile_picture: file,
                    })
                    setProfileNotice(
                      file
                        ? tPhotos("photoUpdatedNotice")
                        : tPhotos("photoRemovedNotice")
                    )
                  }}
                />
                <div className="space-y-1.5">
                  <Label htmlFor="acc-name">{t("fullName")}</Label>
                  <Input
                    id="acc-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-phone">{t("phone")}</Label>
                  <Input
                    id="acc-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="acc-spec">{t("specialization")}</Label>
                    <Input
                      id="acc-spec"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="acc-lic">{t("licenseNumber")}</Label>
                    <Input
                      id="acc-lic"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={updateProfileMutation.isPending}
                    className="bg-[#087E8B] px-5 text-white hover:bg-[#087E8B]/90"
                  >
                    {updateProfileMutation.isPending
                      ? tCommon("saving")
                      : t("saveProfile")}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Change Password Card */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <KeyRound className="size-4 text-[#087E8B]" />
                <span>{t("changePasswordTitle")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              <p className="mb-4 text-xs leading-relaxed text-[#64748B]">
                {t("changePasswordNote")}
              </p>

              <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="cp-current">{t("currentPassword")}</Label>
                  <div className="relative">
                    <Input
                      id="cp-current"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value)
                        if (passwordValidationError) setPasswordValidationError("")
                      }}
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords((prev) => !prev)}
                      aria-label={
                        showPasswords
                          ? tAuth("hidePasswords")
                          : tAuth("showPasswords")
                      }
                      aria-pressed={showPasswords}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#087E8B]"
                    >
                      {showPasswords ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {currentPasswordError ? (
                    <p className="text-xs text-[#16324F]">{currentPasswordError}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cp-new">{t("newPassword")}</Label>
                  <Input
                    id="cp-new"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value)
                      if (passwordValidationError) setPasswordValidationError("")
                    }}
                    placeholder={t("minCharsPlaceholder")}
                    required
                  />
                  {newPasswordError ? (
                    <p className="text-xs text-[#16324F]">{newPasswordError}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cp-confirm">{t("confirmNewPassword")}</Label>
                  <Input
                    id="cp-confirm"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value)
                      if (passwordValidationError) setPasswordValidationError("")
                    }}
                    required
                  />
                </div>

                {passwordErrorMessage ? (
                  <p
                    className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                    role="alert"
                  >
                    {passwordErrorMessage}
                  </p>
                ) : null}

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={changePasswordMutation.isPending}
                    className="bg-[#087E8B] px-5 text-white hover:bg-[#087E8B]/90"
                  >
                    {changePasswordMutation.isPending
                      ? t("updatingPassword")
                      : t("updatePassword")}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
