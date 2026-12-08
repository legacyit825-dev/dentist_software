"use client"

import { useState, type FormEvent } from "react"
import { Info, Settings } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/providers/AuthProvider"

export default function ClinicSettingsPage() {
  const { session, activeClinic, updateProfile } = useAuth()

  const [fullName, setFullName] = useState(session?.fullName ?? "")
  const [phone, setPhone] = useState(session?.phone ?? "")
  const [specialization, setSpecialization] = useState(session?.specialization ?? "")
  const [licenseNumber, setLicenseNumber] = useState(session?.licenseNumber ?? "")
  const [notice, setNotice] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [saving, setSaving] = useState(false)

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
      setNotice("Saved administrator profile via PATCH /v1/users/auth/me/.")
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update user profile."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:manage_settings"
      requireClinicSelection
    >
      <DashboardShell
        title="Clinic Settings & Admin Profile"
        subtitle={`Workspace details for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/60 p-4 text-xs leading-relaxed text-[#16324F]">
            <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
            <div>
              <strong>Clinic Update Endpoint Pending:</strong> Updating your personal
              admin profile below calls the real{" "}
              <code className="font-mono">PATCH /v1/users/auth/me/</code> Django
              endpoint. Editing clinic-wide metadata requires exposing{" "}
              <code className="font-mono">GET/PATCH /v1/clinics/</code> in{" "}
              <code className="font-mono">backend/apps/clinics/router.py</code>.
            </div>
          </div>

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
                  <span>My Admin Profile (`/v1/users/auth/me/`)</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6">
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-name">Full Name</Label>
                    <Input
                      id="set-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-phone">Phone Number</Label>
                    <Input
                      id="set-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="set-spec">Specialization</Label>
                      <Input
                        id="set-spec"
                        value={specialization}
                        onChange={(e) => setSpecialization(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="set-lic">License Number</Label>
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
                      {saving ? "Saving..." : "Update Profile"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="text-base font-semibold text-[#16324F]">
                  Attached Django Clinic Workspace
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-6 text-sm">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-xs text-[#64748B]">Clinic Name</p>
                  <p className="font-semibold text-[#16324F]">
                    {activeClinic?.name ?? "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-xs text-[#64748B]">Clinic ID &amp; Slug</p>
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
