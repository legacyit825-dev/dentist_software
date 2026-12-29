"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Camera, FileHeart, Grid2x2, Pencil, Search, UserPlus } from "lucide-react"
import { useTranslations } from "next-intl"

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
import { Textarea } from "@/components/ui/textarea"
import { hasPermission } from "@/config/roles"
import { setPatientPhoto, useClinicPhotos } from "@/lib/photoStorage"
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type DjangoPatientDto,
} from "@/services/clinicApiService"

export default function ClinicPatientsPage() {
  const t = useTranslations("DashboardPages.patients")
  const tPhotos = useTranslations("DashboardPages.photos")
  const tOdont = useTranslations("DashboardPages.odontogram")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")
  const role = session?.activeRole
  const canWrite = hasPermission(role, "patients:write", activeClinic)
  const canRegisterPatient = canWrite && role !== "DENTIST"
  const canClinicalRead = hasPermission(role, "clinical:read", activeClinic)
  const { getPatientPhoto } = useClinicPhotos(clinicId)

  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [dateOfBirth, setDateOfBirth] = useState("")
  const [address, setAddress] = useState("")
  const [registerPhoto, setRegisterPhoto] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState("")

  const [editingPatient, setEditingPatient] = useState<DjangoPatientDto | null>(null)
  const [editPhone, setEditPhone] = useState("")
  const [editEmail, setEditEmail] = useState("")
  const [editAddress, setEditAddress] = useState("")
  const [editPhoto, setEditPhoto] = useState<string | null>(null)
  const [photoTargetPatient, setPhotoTargetPatient] =
    useState<DjangoPatientDto | null>(null)
  const [photoModalValue, setPhotoModalValue] = useState<string | null>(null)

  const [historyPatient, setHistoryPatient] = useState<DjangoPatientDto | null>(null)
  const [histType, setHistType] = useState("allergy")
  const [histTitle, setHistTitle] = useState("")
  const [histDetails, setHistDetails] = useState("")

  const { data: patients = [], isLoading } = useQuery({
    queryKey: ["clinic", clinicId, "patients", search],
    queryFn: () => clinicApiService.getPatients(search || undefined),
    enabled: Boolean(session && clinicId),
  })

  const { data: medicalHistory = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patient-history", historyPatient?.id],
    queryFn: () => clinicApiService.getPatientMedicalHistory(historyPatient!.id),
    enabled: Boolean(session && clinicId && historyPatient && canClinicalRead),
  })

  async function handleCreatePatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!firstName.trim()) return
    setErrorMessage("")
    try {
      const created = await clinicApiService.createPatient({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        date_of_birth: dateOfBirth || null,
        address: address.trim(),
      })
      if (registerPhoto && clinicId) {
        setPatientPhoto(clinicId, created.id, registerPhoto)
      }
      setFirstName("")
      setLastName("")
      setPhone("")
      setEmail("")
      setDateOfBirth("")
      setAddress("")
      setRegisterPhoto(null)
      setDialogOpen(false)
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "patients"],
      })
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t("errCreate")
      )
    }
  }

  async function handleSaveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingPatient) return
    setErrorMessage("")
    try {
      await clinicApiService.updatePatient(editingPatient.id, {
        phone: editPhone.trim(),
        email: editEmail.trim(),
        address: editAddress.trim(),
      })
      if (clinicId) {
        setPatientPhoto(clinicId, editingPatient.id, editPhoto)
      }
      setEditingPatient(null)
      setEditPhoto(null)
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "patients"],
      })
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t("errUpdate")
      )
    }
  }

  async function handleAddMedicalHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!historyPatient || !histTitle.trim()) return
    await clinicApiService.createPatientMedicalHistory(historyPatient.id, {
      type: histType,
      title: histTitle.trim(),
      details: histDetails.trim(),
      noted_on: new Date().toISOString().slice(0, 10),
    })
    setHistTitle("")
    setHistDetails("")
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "patient-history", historyPatient.id],
    })
  }

  return (
    <ProtectedRouteGuard requiredPermission="patients:read" requireClinicSelection>
      <DashboardShell
        title={role === "DENTIST" ? t("myPatientsTitle") : t("title")}
        subtitle={t("subtitle", { name: clinicName })}
        actions={
          canRegisterPatient ? (
            <Button
              type="button"
              onClick={() => {
                setErrorMessage("")
                setDialogOpen(true)
              }}
              className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
            >
              <UserPlus className="size-4" />
              <span>{t("registerBtn")}</span>
            </Button>
          ) : null
        }
      >
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="flex flex-col gap-3 px-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base font-semibold text-[#16324F]">
              {t("directoryTitle", { count: patients.length })}
            </CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-[#64748B]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="h-9 border-[#E2E8F0] bg-white pl-9 text-sm"
              />
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto px-6">
            {isLoading ? (
              <p className="text-sm text-[#64748B]">{t("loading")}</p>
            ) : patients.length === 0 ? (
              <p className="text-sm text-[#64748B]">{t("empty")}</p>
            ) : (
              <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-3 pr-4">{t("code")}</th>
                    <th className="py-3 pr-4">{t("name")}</th>
                    <th className="py-3 pr-4">{t("contact")}</th>
                    <th className="py-3 pr-4">{tCommon("address")}</th>
                    <th className="py-3 pr-4">{tCommon("status")}</th>
                    <th className="py-3 text-right">{tCommon("actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {patients.map((patient) => (
                    <tr key={patient.id}>
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#087E8B]">
                        {patient.patient_code}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            disabled={!canWrite}
                            onClick={() => {
                              if (!canWrite) return
                              setPhotoTargetPatient(patient)
                              setPhotoModalValue(getPatientPhoto(patient.id))
                            }}
                            aria-label={tPhotos("patientPhotoActionAria")}
                            className="rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#087E8B] disabled:pointer-events-none"
                          >
                            <EntityAvatar
                              src={getPatientPhoto(patient.id)}
                              name={`${patient.first_name} ${patient.last_name}`.trim()}
                              size="sm"
                            />
                          </button>
                          <div>
                            <p className="font-semibold text-[#16324F]">
                              {patient.first_name} {patient.last_name}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {tCommon("dob")} {patient.date_of_birth ?? "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                        <p>{patient.phone || "—"}</p>
                        <p>{patient.email || "—"}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                        {patient.address || "—"}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={patient.is_active ? "default" : "outline"}>
                          {patient.is_active
                            ? tCommon("active")
                            : tCommon("inactive")}
                        </Badge>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canClinicalRead ? (
                            <Link href={`/dashboard/treatment-plans?patientId=${patient.id}`}>
                              <Button
                                type="button"
                                variant="outline"
                                className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F] hover:bg-[#F8FAFC]"
                              >
                                <Grid2x2 className="size-3.5 text-[#087E8B]" />
                                <span>{tOdont("openChartBtn")}</span>
                              </Button>
                            </Link>
                          ) : null}
                          {canClinicalRead ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setHistoryPatient(patient)}
                              className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                            >
                              <FileHeart className="size-3.5" />
                              <span>{t("historyBtn")}</span>
                            </Button>
                          ) : null}
                          {canWrite ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setPhotoTargetPatient(patient)
                                setPhotoModalValue(getPatientPhoto(patient.id))
                              }}
                              className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                            >
                              <Camera className="size-3.5 text-[#087E8B]" />
                              <span>
                                {getPatientPhoto(patient.id)
                                  ? tPhotos("updatePhotoBtn")
                                  : tPhotos("addPhotoBtn")}
                              </span>
                            </Button>
                          ) : null}
                          {canWrite ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setEditingPatient(patient)
                                setEditPhone(patient.phone)
                                setEditEmail(patient.email)
                                setEditAddress(patient.address)
                                setEditPhoto(getPatientPhoto(patient.id))
                              }}
                              className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                            >
                              <Pencil className="size-3.5 text-[#087E8B]" />
                              <span>{t("contactBtn")}</span>
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        {/* Register Patient Dialog */}
        {canRegisterPatient ? (
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open)
              if (!open) setRegisterPhoto(null)
            }}
          >
          <DialogContent className="max-h-[90vh] overflow-y-auto border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("createTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("createDesc", { name: clinicName })}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreatePatient} className="mt-2 space-y-4">
              <PhotoUploadField
                value={registerPhoto}
                name={
                  `${firstName} ${lastName}`.trim() || tCommon("patient")
                }
                label={tPhotos("patientPhotoLabel")}
                uploadLabel={tPhotos("uploadPhoto")}
                changeLabel={tPhotos("changePhoto")}
                removeLabel={tPhotos("removePhoto")}
                hint={tPhotos("photoHint")}
                invalidTypeError={tPhotos("errInvalidType")}
                fileTooLargeError={tPhotos("errTooLarge")}
                onChange={setRegisterPhoto}
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pat-first">{t("firstNameLabel")}</Label>
                  <Input
                    id="pat-first"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pat-last">{t("lastNameLabel")}</Label>
                  <Input
                    id="pat-last"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pat-phone">{tCommon("phone")}</Label>
                  <Input
                    id="pat-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pat-dob">{t("dobLabel")}</Label>
                  <Input
                    id="pat-dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pat-email">{tCommon("email")}</Label>
                <Input
                  id="pat-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pat-address">{tCommon("address")}</Label>
                <Input
                  id="pat-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              {errorMessage ? (
                <p className="text-xs font-medium text-[#16324F]">{errorMessage}</p>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  {t("savePatient")}
                </Button>
              </div>
            </form>
          </DialogContent>
          </Dialog>
        ) : null}

        {/* Edit Patient Photo Dialog */}
        <Dialog
          open={Boolean(photoTargetPatient)}
          onOpenChange={(open) => !open && setPhotoTargetPatient(null)}
        >
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {tPhotos("editPatientPhotoTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {photoTargetPatient
                  ? `${photoTargetPatient.first_name} ${photoTargetPatient.last_name}`.trim()
                  : ""}
              </DialogDescription>
            </DialogHeader>

            {photoTargetPatient ? (
              <div className="space-y-4 pt-1">
                <PhotoUploadField
                  value={photoModalValue}
                  name={`${photoTargetPatient.first_name} ${photoTargetPatient.last_name}`.trim()}
                  label={tPhotos("patientPhotoLabel")}
                  uploadLabel={tPhotos("uploadPhoto")}
                  changeLabel={tPhotos("changePhoto")}
                  removeLabel={tPhotos("removePhoto")}
                  hint={tPhotos("photoHint")}
                  invalidTypeError={tPhotos("errInvalidType")}
                  fileTooLargeError={tPhotos("errTooLarge")}
                  onChange={setPhotoModalValue}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPhotoTargetPatient(null)}
                  >
                    {tCommon("cancel")}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      if (clinicId) {
                        setPatientPhoto(
                          clinicId,
                          photoTargetPatient.id,
                          photoModalValue
                        )
                      }
                      setPhotoTargetPatient(null)
                    }}
                    className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                  >
                    {tPhotos("savePhotoBtn")}
                  </Button>
                </div>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>

        {/* Edit Patient Contact Dialog */}
        <Dialog
          open={Boolean(editingPatient)}
          onOpenChange={(open) => !open && setEditingPatient(null)}
        >
          <DialogContent className="max-h-[90vh] overflow-y-auto border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("editTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("editDesc", {
                  name: `${editingPatient?.first_name ?? ""} ${
                    editingPatient?.last_name ?? ""
                  }`.trim(),
                })}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSaveContact} className="mt-2 space-y-4">
              {editingPatient ? (
                <PhotoUploadField
                  value={editPhoto}
                  name={`${editingPatient.first_name} ${editingPatient.last_name}`.trim()}
                  label={tPhotos("patientPhotoLabel")}
                  uploadLabel={tPhotos("uploadPhoto")}
                  changeLabel={tPhotos("changePhoto")}
                  removeLabel={tPhotos("removePhoto")}
                  hint={tPhotos("photoHint")}
                  invalidTypeError={tPhotos("errInvalidType")}
                  fileTooLargeError={tPhotos("errTooLarge")}
                  onChange={setEditPhoto}
                />
              ) : null}
              <div className="space-y-1.5">
                <Label htmlFor="edit-pat-phone">{tCommon("phone")}</Label>
                <Input
                  id="edit-pat-phone"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-pat-email">{tCommon("email")}</Label>
                <Input
                  id="edit-pat-email"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-pat-address">{tCommon("address")}</Label>
                <Input
                  id="edit-pat-address"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingPatient(null)}
                >
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  {t("updateContactBtn")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Medical History Dialog (Clinical roles only) */}
        <Dialog
          open={Boolean(historyPatient)}
          onOpenChange={(open) => !open && setHistoryPatient(null)}
        >
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("historyTitle", {
                  name: `${historyPatient?.first_name ?? ""} ${
                    historyPatient?.last_name ?? ""
                  }`.trim(),
                })}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("historyDesc")}
              </DialogDescription>
            </DialogHeader>

            <div className="max-h-56 space-y-2 overflow-y-auto">
              {medicalHistory.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  {t("noHistory")}
                </p>
              ) : (
                medicalHistory.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#16324F]">
                        {item.title}
                      </span>
                      <Badge variant="outline">{item.type}</Badge>
                    </div>
                    {item.details ? (
                      <p className="mt-1 text-xs text-[#64748B]">{item.details}</p>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            {hasPermission(role, "clinical:write", activeClinic) ? (
              <form
                onSubmit={handleAddMedicalHistory}
                className="space-y-3 border-t border-[#E2E8F0] pt-3"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="mh-type">{t("categoryLabel")}</Label>
                    <select
                      id="mh-type"
                      value={histType}
                      onChange={(e) => setHistType(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs text-[#16324F]"
                    >
                      <option value="allergy">allergy</option>
                      <option value="condition">condition</option>
                      <option value="medication">medication</option>
                      <option value="surgery">surgery</option>
                      <option value="other">other</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="mh-title">{t("titleLabel")}</Label>
                    <Input
                      id="mh-title"
                      value={histTitle}
                      onChange={(e) => setHistTitle(e.target.value)}
                      placeholder={t("titlePlaceholder")}
                      required
                    />
                  </div>
                </div>
                <Textarea
                  rows={2}
                  value={histDetails}
                  onChange={(e) => setHistDetails(e.target.value)}
                  placeholder={t("detailsPlaceholder")}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    className="h-8 bg-[#087E8B] px-3 text-xs text-white hover:bg-[#087E8B]/90"
                  >
                    {t("addHistoryBtn")}
                  </Button>
                </div>
              </form>
            ) : null}
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
