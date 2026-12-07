"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarPlus } from "lucide-react"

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
import { hasPermission } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"
import type { AppointmentStatus } from "@/types/saas"

export default function ClinicAppointmentsPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const canWrite = hasPermission(session?.activeRole, "appointments:write")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [patientName, setPatientName] = useState("")
  const [dentistName, setDentistName] = useState("Dr. Elena Martinez")
  const [treatmentType, setTreatmentType] = useState("General Checkup")
  const [date, setDate] = useState("2026-12-09")
  const [time, setTime] = useState("10:30 AM")
  const [room, setRoom] = useState("Suite 1")

  const { data: appointments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "appointments"],
    queryFn: () => clinicApiService.getAppointments(session, clinicId),
    enabled: Boolean(session && clinicId),
  })

  async function handleStatusChange(id: string, status: AppointmentStatus) {
    if (!clinicId) return
    await clinicApiService.updateAppointmentStatus(session, clinicId, id, status)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "appointments"],
    })
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!clinicId || !patientName.trim()) return
    await clinicApiService.createAppointment(session, clinicId, {
      patientName,
      dentistName,
      treatmentType,
      date,
      time,
      room,
    })
    setPatientName("")
    setDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "appointments"],
    })
  }

  return (
    <ProtectedRouteGuard
      requiredPermission="appointments:read"
      requireClinicSelection
    >
      <DashboardShell
        title="Clinic Appointments"
        subtitle={`Schedule and chair status for ${activeClinic?.name ?? "Clinic"}`}
        actions={
          canWrite ? (
            <Button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
            >
              <CalendarPlus className="size-4" />
              <span>New Appointment</span>
            </Button>
          ) : null
        }
      >
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="px-6 pb-3">
            <CardTitle className="text-base font-semibold text-[#16324F]">
              Appointments ({appointments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto px-6">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                  <th className="py-3 pr-4">Date &amp; Time</th>
                  <th className="py-3 pr-4">Patient</th>
                  <th className="py-3 pr-4">Treatment</th>
                  <th className="py-3 pr-4">Dentist</th>
                  <th className="py-3 pr-4">Room</th>
                  <th className="py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {appointments.map((appt) => (
                  <tr key={appt.id}>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-[#16324F]">{appt.date}</p>
                      <p className="text-xs text-[#64748B]">{appt.time}</p>
                    </td>
                    <td className="py-3.5 pr-4 font-semibold text-[#16324F]">
                      {appt.patientName}
                    </td>
                    <td className="py-3.5 pr-4 text-[#64748B]">
                      {appt.treatmentType}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                      {appt.dentistName}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#64748B]">{appt.room}</td>
                    <td className="py-3.5 text-right">
                      {canWrite ? (
                        <select
                          aria-label={`Status for ${appt.patientName}`}
                          value={appt.status}
                          onChange={(e) =>
                            void handleStatusChange(
                              appt.id,
                              e.target.value as AppointmentStatus
                            )
                          }
                          className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#16324F]"
                        >
                          <option value="SCHEDULED">SCHEDULED</option>
                          <option value="CHECKED_IN">CHECKED_IN</option>
                          <option value="IN_CHAIR">IN_CHAIR</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      ) : (
                        <Badge variant="outline">{appt.status}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md bg-white border border-[#E2E8F0] p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Book Clinic Appointment
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Scoped strictly to {activeClinic?.name}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-appt-patient">Patient Name *</Label>
                <Input
                  id="new-appt-patient"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Patient full name"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-appt-date">Date</Label>
                  <Input
                    id="new-appt-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-appt-time">Time</Label>
                  <Input
                    id="new-appt-time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-appt-dentist">Dentist</Label>
                  <Input
                    id="new-appt-dentist"
                    value={dentistName}
                    onChange={(e) => setDentistName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-appt-room">Room</Label>
                  <Input
                    id="new-appt-room"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-appt-type">Treatment</Label>
                <Input
                  id="new-appt-type"
                  value={treatmentType}
                  onChange={(e) => setTreatmentType(e.target.value)}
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
                  Save Appointment
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
