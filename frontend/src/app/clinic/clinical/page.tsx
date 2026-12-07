"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { FilePlus2, Pill } from "lucide-react"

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

  const canClinicalWrite = hasPermission(session?.activeRole, "clinical:write")
  const canRxRead = hasPermission(session?.activeRole, "prescriptions:read")
  const canRxWrite = hasPermission(session?.activeRole, "prescriptions:write")

  const [noteDialogOpen, setNoteDialogOpen] = useState(false)
  const [rxDialogOpen, setRxDialogOpen] = useState(false)

  const [patientName, setPatientName] = useState("")
  const [toothNotation, setToothNotation] = useState("")
  const [diagnosis, setDiagnosis] = useState("")
  const [treatmentPerformed, setTreatmentPerformed] = useState("")
  const [clinicalNote, setClinicalNote] = useState("")

  const [rxPatient, setRxPatient] = useState("")
  const [medication, setMedication] = useState("")
  const [dosage, setDosage] = useState("")
  const [duration, setDuration] = useState("")

  const { data: records = [] } = useQuery({
    queryKey: ["clinic", clinicId, "clinical"],
    queryFn: () => clinicApiService.getClinicalRecords(session, clinicId),
    enabled: Boolean(session && clinicId),
  })

  const { data: prescriptions = [] } = useQuery({
    queryKey: ["clinic", clinicId, "prescriptions"],
    queryFn: () => clinicApiService.getPrescriptions(session, clinicId),
    enabled: Boolean(session && clinicId && canRxRead),
  })

  async function handleCreateRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!clinicId || !patientName.trim() || !diagnosis.trim()) return
    await clinicApiService.createClinicalRecord(session, clinicId, {
      patientName,
      toothNotation: toothNotation || "General Exam",
      diagnosis,
      treatmentPerformed,
      clinicalNote,
    })
    setPatientName("")
    setToothNotation("")
    setDiagnosis("")
    setTreatmentPerformed("")
    setClinicalNote("")
    setNoteDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "clinical"],
    })
  }

  async function handleCreatePrescription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!clinicId || !rxPatient.trim() || !medication.trim()) return
    await clinicApiService.createPrescription(session, clinicId, {
      patientName: rxPatient,
      medication,
      dosage,
      duration,
    })
    setRxPatient("")
    setMedication("")
    setDosage("")
    setDuration("")
    setRxDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "prescriptions"],
    })
  }

  return (
    <ProtectedRouteGuard requiredPermission="clinical:read" requireClinicSelection>
      <DashboardShell
        title="Dental Charts, Clinical Notes & Prescriptions"
        subtitle={`Protected clinical records for ${activeClinic?.name ?? "Clinic"}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canClinicalWrite ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setNoteDialogOpen(true)}
                className="h-9 border-[#087E8B] bg-white px-3.5 text-xs font-medium text-[#087E8B] hover:bg-[#DFF5F5]"
              >
                <FilePlus2 className="size-4" />
                <span>Add Chart Note</span>
              </Button>
            ) : null}
            {canRxWrite ? (
              <Button
                type="button"
                onClick={() => setRxDialogOpen(true)}
                className="h-9 bg-[#087E8B] px-3.5 text-xs font-medium text-white hover:bg-[#087E8B]/90"
              >
                <Pill className="size-4" />
                <span>Issue Prescription</span>
              </Button>
            ) : null}
          </div>
        }
      >
        <div className="space-y-6">
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                Dental Charts &amp; Treatment Notes ({records.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#16324F]">
                        {rec.patientName}
                      </span>
                      <Badge>{rec.toothNotation}</Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span>{rec.dentistName}</span>
                      <span>·</span>
                      <span>{rec.recordedAt}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs font-medium text-[#16324F]">
                    Diagnosis: {rec.diagnosis}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Treatment: {rec.treatmentPerformed}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Notes: {rec.clinicalNote}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          {canRxRead ? (
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
              <CardHeader className="px-6 pb-3">
                <CardTitle className="text-base font-semibold text-[#16324F]">
                  Prescriptions ({prescriptions.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto px-6">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                      <th className="py-2.5 pr-4">Patient</th>
                      <th className="py-2.5 pr-4">Medication</th>
                      <th className="py-2.5 pr-4">Dosage</th>
                      <th className="py-2.5 pr-4">Duration</th>
                      <th className="py-2.5 text-right">Prescribed By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {prescriptions.map((rx) => (
                      <tr key={rx.id}>
                        <td className="py-3 pr-4 font-semibold text-[#16324F]">
                          {rx.patientName}
                        </td>
                        <td className="py-3 pr-4 font-medium text-[#087E8B]">
                          {rx.medication}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#64748B]">
                          {rx.dosage}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#16324F]">
                          {rx.duration}
                        </td>
                        <td className="py-3 text-right text-xs text-[#64748B]">
                          {rx.prescribedBy} ({rx.issuedDate})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
          <DialogContent className="sm:max-w-md bg-white border border-[#E2E8F0] p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Add Dental Chart Entry
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Recorded under {activeClinic?.name}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateRecord} className="mt-2 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="rec-pat">Patient Name *</Label>
                <Input
                  id="rec-pat"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rec-tooth">Tooth / Area</Label>
                <Input
                  id="rec-tooth"
                  placeholder="#14 (Upper Left First Molar)"
                  value={toothNotation}
                  onChange={(e) => setToothNotation(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rec-diag">Diagnosis *</Label>
                <Input
                  id="rec-diag"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rec-tx">Treatment Performed</Label>
                <Input
                  id="rec-tx"
                  value={treatmentPerformed}
                  onChange={(e) => setTreatmentPerformed(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rec-note">Clinical Notes</Label>
                <Textarea
                  id="rec-note"
                  rows={3}
                  value={clinicalNote}
                  onChange={(e) => setClinicalNote(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setNoteDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  Save Entry
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={rxDialogOpen} onOpenChange={setRxDialogOpen}>
          <DialogContent className="sm:max-w-md bg-white border border-[#E2E8F0] p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Issue Prescription
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Restricted to Dentist and Clinic Admin roles.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreatePrescription} className="mt-2 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="rx-pat">Patient Name *</Label>
                <Input
                  id="rx-pat"
                  value={rxPatient}
                  onChange={(e) => setRxPatient(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rx-med">Medication *</Label>
                <Input
                  id="rx-med"
                  placeholder="Amoxicillin 500mg"
                  value={medication}
                  onChange={(e) => setMedication(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rx-dose">Dosage Instructions</Label>
                <Input
                  id="rx-dose"
                  placeholder="1 capsule every 8 hours"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rx-dur">Duration</Label>
                <Input
                  id="rx-dur"
                  placeholder="7 days"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRxDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  Issue Rx
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
