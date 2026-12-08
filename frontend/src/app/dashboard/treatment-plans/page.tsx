"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ClipboardList, Plus } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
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
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type DjangoTreatmentStatus,
} from "@/services/clinicApiService"

export default function TreatmentPlansPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const canWrite = hasPermission(session?.activeRole, "treatment_plans:write", activeClinic)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [patientId, setPatientId] = useState("")
  const [serviceId, setServiceId] = useState("")
  const [dentistId, setDentistId] = useState(session?.userId ?? "")
  const [toothNumber, setToothNumber] = useState("")
  const [notes, setNotes] = useState("")
  const [followupAdvice, setFollowupAdvice] = useState("")

  const { data: treatments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "treatments"],
    queryFn: () => clinicApiService.getTreatments(),
    enabled: Boolean(session && clinicId),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const { data: services = [] } = useQuery({
    queryKey: ["clinic", clinicId, "services"],
    queryFn: () => clinicApiService.getServices(),
    enabled: Boolean(session && clinicId),
  })

  const patientMap = new Map(
    patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])
  )
  const serviceMap = new Map(services.map((s) => [s.id, s.name]))

  async function handleCreateTreatment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!patientId || !serviceId || !dentistId) return

    await clinicApiService.createTreatment({
      patient: Number(patientId),
      service: Number(serviceId),
      dentist: Number(dentistId),
      tooth_number: toothNumber.trim(),
      planned_on: new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
      followup_advice: followupAdvice.trim(),
    })

    setToothNumber("")
    setNotes("")
    setFollowupAdvice("")
    setDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "treatments"],
    })
  }

  async function handleStatusChange(id: number, status: DjangoTreatmentStatus) {
    await clinicApiService.updateTreatment(id, { status })
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "treatments"],
    })
  }

  return (
    <ProtectedRouteGuard
      requiredPermission="treatment_plans:read"
      requireClinicSelection
    >
      <DashboardShell
        title="Treatment Plans"
        subtitle={`Planned and in-progress treatments (/v1/treatments/) for ${activeClinic?.name ?? "Clinic"}`}
        actions={
          canWrite ? (
            <Button
              type="button"
              onClick={() => {
                if (!patientId && patients[0]) setPatientId(String(patients[0].id))
                if (!serviceId && services[0]) setServiceId(String(services[0].id))
                if (!dentistId && session?.userId) setDentistId(session.userId)
                setDialogOpen(true)
              }}
              className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
            >
              <Plus className="size-4" />
              <span>Plan Treatment</span>
            </Button>
          ) : null
        }
      >
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="px-6 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
              <ClipboardList className="size-4 text-[#087E8B]" />
              <span>Patient Treatments ({treatments.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 px-6">
            {treatments.length === 0 ? (
              <p className="text-sm text-[#64748B]">No treatment plans created yet.</p>
            ) : (
              treatments.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#16324F]">
                        {serviceMap.get(tx.service) ?? `Service #${tx.service}`}
                      </span>
                      <Badge variant={tx.status === "completed" ? "default" : "outline"}>
                        {tx.status}
                      </Badge>
                      {tx.tooth_number ? (
                        <Badge variant="outline">Tooth #{tx.tooth_number}</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs font-medium text-[#087E8B]">
                      {patientMap.get(tx.patient) ?? `Patient #${tx.patient}`} · $
                      {tx.cost}
                    </p>
                    {tx.notes ? (
                      <p className="text-xs text-[#64748B]">{tx.notes}</p>
                    ) : null}
                  </div>

                  {canWrite ? (
                    <div className="shrink-0">
                      <select
                        value={tx.status}
                        aria-label={`Status for treatment ${tx.id}`}
                        onChange={(e) =>
                          void handleStatusChange(
                            tx.id,
                            e.target.value as DjangoTreatmentStatus
                          )
                        }
                        className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#16324F]"
                      >
                        <option value="planned">planned</option>
                        <option value="in_progress">in_progress</option>
                        <option value="completed">completed</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </div>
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
                Plan Treatment
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Creates a treatment record via `POST /v1/treatments/`.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateTreatment} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tp-pat">Patient *</Label>
                <select
                  id="tp-pat"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                >
                  <option value="">Select patient...</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.first_name} {p.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp-svc">Service *</Label>
                <select
                  id="tp-svc"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  required
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                >
                  <option value="">Select service...</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (${s.price})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tp-den">Dentist ID *</Label>
                  <Input
                    id="tp-den"
                    type="number"
                    value={dentistId}
                    onChange={(e) => setDentistId(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tp-tooth">Tooth #</Label>
                  <Input
                    id="tp-tooth"
                    value={toothNumber}
                    onChange={(e) => setToothNumber(e.target.value)}
                    placeholder="19"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp-notes">Treatment Notes</Label>
                <Textarea
                  id="tp-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp-advice">Follow-up Advice</Label>
                <Input
                  id="tp-advice"
                  value={followupAdvice}
                  onChange={(e) => setFollowupAdvice(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  Save Treatment
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
