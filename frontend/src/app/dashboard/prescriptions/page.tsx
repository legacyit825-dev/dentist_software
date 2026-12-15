"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Pill } from "lucide-react"
import { useTranslations } from "next-intl"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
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
import { hasPermission } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"

export default function PrescriptionsPage() {
  const t = useTranslations("DashboardPages.prescriptions")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")
  const canWrite = hasPermission(session?.activeRole, "prescriptions:write", activeClinic)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [patientId, setPatientId] = useState("")
  const [dentistId, setDentistId] = useState(session?.userId ?? "")
  const [medicineName, setMedicineName] = useState("")
  const [dosage, setDosage] = useState("")
  const [frequency, setFrequency] = useState("")
  const [duration, setDuration] = useState("")
  const [instructions, setInstructions] = useState("")

  const { data: prescriptions = [] } = useQuery({
    queryKey: ["clinic", clinicId, "prescriptions"],
    queryFn: () => clinicApiService.getPrescriptions(),
    enabled: Boolean(session && clinicId),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const patientMap = new Map(
    patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])
  )

  async function handleCreatePrescription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!patientId || !dentistId || !medicineName.trim()) return

    await clinicApiService.createPrescription({
      patient: Number(patientId),
      dentist: Number(dentistId),
      issued_on: new Date().toISOString().slice(0, 10),
      notes: instructions.trim(),
      items: [
        {
          medicine_name: medicineName.trim(),
          dosage: dosage.trim(),
          frequency: frequency.trim(),
          duration: duration.trim(),
          instructions: instructions.trim(),
        },
      ],
    })

    setMedicineName("")
    setDosage("")
    setFrequency("")
    setDuration("")
    setInstructions("")
    setDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "prescriptions"],
    })
  }

  return (
    <ProtectedRouteGuard
      requiredPermission="prescriptions:read"
      requireClinicSelection
    >
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
        actions={
          canWrite ? (
            <Button
              type="button"
              onClick={() => {
                if (!patientId && patients[0]) setPatientId(String(patients[0].id))
                if (!dentistId && session?.userId) setDentistId(session.userId)
                setDialogOpen(true)
              }}
              className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
            >
              <Pill className="size-4" />
              <span>{t("issueBtn")}</span>
            </Button>
          ) : null
        }
      >
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="px-6 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
              <Pill className="size-4 text-[#087E8B]" />
              <span>{t("listTitle", { count: prescriptions.length })}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 px-6">
            {prescriptions.length === 0 ? (
              <p className="text-sm text-[#64748B]">{t("empty")}</p>
            ) : (
              prescriptions.map((rx) => (
                <div
                  key={rx.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#16324F]">
                      {patientMap.get(rx.patient) ??
                        `${tCommon("patient")} #${rx.patient}`}
                    </span>
                    <span className="text-xs text-[#64748B]">
                      {t("issuedMeta", {
                        date: rx.issued_on,
                        dentist: rx.dentist,
                      })}
                    </span>
                  </div>
                  {rx.items.length > 0 ? (
                    <ul className="mt-2 space-y-1 text-xs text-[#16324F]">
                      {rx.items.map((item, idx) => (
                        <li key={item.id ?? idx}>
                          <strong className="text-[#087E8B]">
                            {item.medicine_name}
                          </strong>{" "}
                          — {item.dosage} {item.frequency} ({item.duration})
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {rx.notes ? (
                    <p className="mt-1.5 text-xs text-[#64748B]">{rx.notes}</p>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("dialogTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("dialogDesc")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreatePrescription} className="mt-2 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="rx-pat">{t("patientRequired")}</Label>
                  <select
                    id="rx-pat"
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    required
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                  >
                    <option value="">{tCommon("selectPatient")}</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.first_name} {p.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rx-den">{t("dentistIdRequired")}</Label>
                  <Input
                    id="rx-den"
                    type="number"
                    value={dentistId}
                    onChange={(e) => setDentistId(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rx-med">{t("medicineRequired")}</Label>
                <Input
                  id="rx-med"
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  placeholder="Amoxicillin 500mg"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="rx-dos">{t("dosageRequired")}</Label>
                  <Input
                    id="rx-dos"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder={t("dosagePlaceholder")}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rx-freq">{t("frequencyLabel")}</Label>
                  <Input
                    id="rx-freq"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    placeholder="TID"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rx-dur">{t("durationLabel")}</Label>
                  <Input
                    id="rx-dur"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder={t("durationPlaceholder")}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rx-inst">{t("instructionsLabel")}</Label>
                <Input
                  id="rx-inst"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </div>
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
                  {t("submitRxBtn")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
