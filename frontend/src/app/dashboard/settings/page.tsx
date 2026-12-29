"use client"

import { useState, type FormEvent } from "react"
import { Settings } from "lucide-react"
import { useTranslations } from "next-intl"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { ThemeSettingsCard } from "@/components/dashboard/ThemeSettingsCard"
import { PhotoUploadField } from "@/components/shared/PhotoAvatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { hasPermission, SUPPORTED_ROLES } from "@/config/roles"
import { setStaffPhoto, useClinicPhotos } from "@/lib/photoStorage"
import { useAuth } from "@/providers/AuthProvider"

export default function ClinicSettingsPage() {
  const t = useTranslations("DashboardPages.settings")
  const tPhotos = useTranslations("DashboardPages.photos")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic, updateProfile } = useAuth()
  const clinicId = activeClinic?.id ?? ""
  const clinicNameFallback = activeClinic?.name ?? tCommon("clinicFallback")
  const canManageClinicSettings = hasPermission(
    session?.activeRole,
    "clinic:manage_settings",
    activeClinic
  )
  const { getStaffPhoto } = useClinicPhotos(clinicId)
  const currentSavedPhoto = getStaffPhoto(session?.userId, session?.email)

  const [fullName, setFullName] = useState(session?.fullName ?? "")
  const [phone, setPhone] = useState(session?.phone ?? "")
  const [specialization, setSpecialization] = useState(session?.specialization ?? "")
  const [licenseNumber, setLicenseNumber] = useState(session?.licenseNumber ?? "")
  const [photoDraft, setPhotoDraft] = useState<string | null>(null)
  const [photoDirty, setPhotoDirty] = useState(false)
  const [notice, setNotice] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [saving, setSaving] = useState(false)

  const effectivePhoto = photoDirty ? photoDraft : currentSavedPhoto

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice("")
    setErrorMessage("")
    setSaving(true)
    try {
      await updateProfile({
        name: fullName.trim(),
        phone: phone.trim(),
        specialization: specialization.trim(),
        license_number: licenseNumber.trim(),
      })
      if (photoDirty && clinicId && session?.userId) {
        setStaffPhoto(clinicId, session.userId, session.email, photoDraft)
        setPhotoDirty(false)
      }
      setNotice(
        canManageClinicSettings ? t("savedNotice") : t("staffSavedNotice")
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t("saveError")
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <ProtectedRouteGuard
      allowedRoles={SUPPORTED_ROLES}
      requireClinicSelection
    >
      <DashboardShell
        title={canManageClinicSettings ? t("title") : t("staffTitle")}
        subtitle={
          canManageClinicSettings
            ? t("subtitle", { name: clinicNameFallback })
            : t("staffSubtitle", { name: clinicNameFallback })
        }
      >
        <div className="space-y-6">
          <ThemeSettingsCard />

          {notice ? (
            <div className="rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] px-4 py-2.5 text-xs font-medium text-[#16324F]">
              {notice}
            </div>
          ) : null}

          {errorMessage ? (
            <div className="rounded-lg border border-[#16324F]/25 bg-white px-4 py-2.5 text-xs font-medium text-[#16324F]">
              {errorMessage}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <Settings className="size-4 text-[#087E8B]" />
                  <span>
                    {canManageClinicSettings
                      ? t("profileCardTitle")
                      : t("staffProfileCardTitle")}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6">
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <PhotoUploadField
                    value={effectivePhoto}
                    name={fullName.trim() || session?.fullName || "User"}
                    label={tPhotos("profilePhotoLabel")}
                    uploadLabel={tPhotos("uploadPhoto")}
                    changeLabel={tPhotos("changePhoto")}
                    removeLabel={tPhotos("removePhoto")}
                    hint={tPhotos("photoHint")}
                    invalidTypeError={tPhotos("errInvalidType")}
                    fileTooLargeError={tPhotos("errTooLarge")}
                    onChange={(next) => {
                      setPhotoDraft(next)
                      setPhotoDirty(true)
                      if (clinicId && session?.userId) {
                        setStaffPhoto(clinicId, session.userId, session.email, next)
                        setPhotoDirty(false)
                      }
                    }}
                  />
                  <div className="space-y-1.5">
                    <Label htmlFor="set-name">{t("fullName")}</Label>
                    <Input
                      id="set-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-phone">{t("phone")}</Label>
                    <Input
                      id="set-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="set-spec">{t("specialization")}</Label>
                      <Input
                        id="set-spec"
                        value={specialization}
                        onChange={(e) => setSpecialization(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="set-lic">{t("licenseNumber")}</Label>
                      <Input
                        id="set-lic"
                        value={licenseNumber}
                        onChange={(e) => setLicenseNumber(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      disabled={saving}
                      className="bg-[#087E8B] px-5 text-white hover:bg-[#087E8B]/90"
                    >
                      {saving ? tCommon("saving") : t("updateProfile")}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="text-base font-semibold text-[#16324F]">
                  {t("workspaceCardTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-6 text-sm">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-xs text-[#64748B]">{t("clinicName")}</p>
                  <p className="font-semibold text-[#16324F]">
                    {activeClinic?.name ?? "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-xs text-[#64748B]">{t("clinicIdSlug")}</p>
                  <p className="font-mono text-xs font-medium text-[#087E8B]">
                    #{activeClinic?.id} · {activeClinic?.slug}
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
