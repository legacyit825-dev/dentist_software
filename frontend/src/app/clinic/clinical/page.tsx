"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { FilePlus2, Layers } from "lucide-react"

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
import { clinicApiService } from "@/services/clinicApiService"

export default function ClinicClinicalRecordsPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const canWrite = hasPermission(session?.activeRole, "clinical:write", activeClinic)

  const [visitDialogOpen, setVisitDialogOpen] = useState(false)
  const [toothDialogOpen, setToothDialogOpen] = useState(false)

  const [visitPatientId, setVisitPatientId] = useState("")
  const [visitDentistId, setVisitDentistId] = useState(session?.userId ?? "")
  const [visitDate, setVisitDate] = useState(new Date().toISOString().slice(0, 10))
  const [chiefComplaint, setChiefComplaint] = useState("")
  const [diagnosis, setDiagnosis] = useState("")
  const [visitNotes, setVisitNotes] = useState("")

  const [toothPatientId, setToothPatientId] = useState("")
  const [toothNumber, setToothNumber] = useState("19")
  const [surface, setSurface] = useState("Occlusal")
  const [condition, setCondition] = useState("")
  const [toothNotes, setToothNotes] = useState("")

  const { data: visits = [] } = useQuery({
    queryKey: ["clinic", clinicId, "visits"],
    queryFn: () => clinicApiService.getVisits(),
    enabled: Boolean(session && clinicId),
  })

  const { data: toothRecords = [] } = useQuery({
    queryKey: ["clinic", clinicId, "tooth-records"],
    queryFn: () => clinicApiService.getToothRecords(),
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

  async function handleCreateVisit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!visitPatientId || !visitDentistId) return
    await clinicApiService.createVisit({
      patient: Number(visitPatientId),
      dentist: Number(visitDentistId),
      visit_date: visitDate,
      chief_complaint: chiefComplaint.trim(),
      diagnosis: diagnosis.trim(),
      notes: visitNotes.trim(),
    })
    setChiefComplaint("")
    setDiagnosis("")
    setVisitNotes("")
    setVisitDialogOpen(false)
    await queryClient.invalidateQueries({ queryKey: ["clinic", clinicId, "visits"] })
  }

  async function handleCreateToothRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!toothPatientId || !toothNumber.trim() || !condition.trim()) return
    await clinicApiService.createToothRecord({
      patient: Number(toothPatientId),
      tooth_number: toothNumber.trim(),
      surface: surface.trim(),
      condition: condition.trim(),
      notes: toothNotes.trim(),
    })
    setCondition("")
    setToothNotes("")
    setToothDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "tooth-records"],
    })
  }

  return (
    <ProtectedRouteGuard requiredPermission="clinical:read" requireClinicSelection>
      <DashboardShell
        title="Dental Records & Clinical Visits"
        subtitle={`Visits and tooth chart records (/v1/records/) for ${activeClinic?.name ?? "Clinic"}`}
        actions={
          canWrite ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!visitPatientId && patients[0]) setVisitPatientId(String(patients[0].id))
                  if (!visitDentistId && session?.userId) setVisitDentistId(session.userId)
                  setVisitDialogOpen(true)
                }}
                className="h-9 border-[#087E8B] bg-white px-3.5 text-xs font-medium text-[#087E8B] hover:bg-[#DFF5F5]"
              >
                <FilePlus2 className="size-4" />
                <span>Log Visit</span>
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (!toothPatientId && patients[0]) setToothPatientId(String(patients[0].id))
                  setToothDialogOpen(true)
                }}
                className="h-9 bg-[#087E8B] px-3.5 text-xs font-medium text-white hover:bg-[#087E8B]/90"
              >
                <Layers className="size-4" />
                <span>Add Tooth Record</span>
              </Button>
            </div>
          ) : null
        }
      >
        <div className="space-y-6">
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                Clinical Visits ({visits.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              {visits.length === 0 ? (
                <p className="text-sm text-[#64748B]">No clinical visits logged yet.</p>
              ) : (
                visits.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#16324F]">
                        {patientMap.get(v.patient) ?? `Patient #${v.patient}`}
                      </span>
                      <span className="text-xs text-[#64748B]">
                        {v.visit_date} · Dentist #{v.dentist}
                      </span>
                    </div>
                    {v.chief_complaint ? (
                      <p className="mt-1.5 text-xs text-[#16324F]">
                        Complaint: {v.chief_complaint}
                      </p>
                    ) : null}
                    {v.diagnosis ? (
                      <p className="mt-1 text-xs font-medium text-[#087E8B]">
                        Diagnosis: {v.diagnosis}
                      </p>
                    ) : null}
                    {v.notes ? (
                      <p className="mt-1 text-xs text-[#64748B]">{v.notes}</p>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                Tooth Chart Records ({toothRecords.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              {toothRecords.length === 0 ? (
                <p className="text-sm text-[#64748B]">No tooth records yet.</p>
              ) : (
                toothRecords.map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#16324F]">
                          {patientMap.get(tr.patient) ?? `Patient #${tr.patient}`}
                        </span>
                        <Badge>Tooth #{tr.tooth_number}</Badge>
                        {tr.surface ? (
                          <Badge variant="outline">{tr.surface}</Badge>
                        ) : null}
                      </div>
                      <span className="text-xs font-medium text-[#087E8B]">
                        {tr.condition}
                      </span>
                    </div>
                    {tr.notes ? (
                      <p className="mt-2 text-xs text-[#64748B]">{tr.notes}</p>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Log Visit Dialog */}
        <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Record Clinical Visit
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Saves directly via `POST /v1/records/visits/`.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateVisit} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="vis-pat">Patient *</Label>
                <select
                  id="vis-pat"
                  value={visitPatientId}
                  onChange={(e) => setVisitPatientId(e.target.value)}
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="vis-den">Dentist User ID *</Label>
                  <Input
                    id="vis-den"
                    type="number"
                    value={visitDentistId}
                    onChange={(e) => setVisitDentistId(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="vis-date">Visit Date *</Label>
                  <Input
                    id="vis-date"
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vis-cc">Chief Complaint</Label>
                <Input
                  id="vis-cc"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vis-dx">Diagnosis</Label>
                <Input
                  id="vis-dx"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vis-notes">Clinical Notes</Label>
                <Textarea
                  id="vis-notes"
                  rows={3}
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setVisitDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  Save Visit
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Add Tooth Record Dialog */}
        <Dialog open={toothDialogOpen} onOpenChange={setToothDialogOpen}>
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Add Tooth Record
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Saves directly via `POST /v1/records/tooth-records/`.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateToothRecord} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tr-pat">Patient *</Label>
                <select
                  id="tr-pat"
                  value={toothPatientId}
                  onChange={(e) => setToothPatientId(e.target.value)}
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tr-num">Tooth # *</Label>
                  <Input
                    id="tr-num"
                    value={toothNumber}
                    onChange={(e) => setToothNumber(e.target.value)}
                    placeholder="19"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tr-surf">Surface</Label>
                  <Input
                    id="tr-surf"
                    value={surface}
                    onChange={(e) => setSurface(e.target.value)}
                    placeholder="Occlusal"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tr-cond">Condition *</Label>
                <Input
                  id="tr-cond"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  placeholder="Caries / Crown intact"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tr-notes">Notes</Label>
                <Textarea
                  id="tr-notes"
                  rows={2}
                  value={toothNotes}
                  onChange={(e) => setToothNotes(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setToothDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  Save Record
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
