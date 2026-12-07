"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Search, UserPlus } from "lucide-react"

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

export default function ClinicPatientsPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const canWrite = hasPermission(session?.activeRole, "patients:write")

  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [dateOfBirth, setDateOfBirth] = useState("1990-05-12")
  const [assignedDentist, setAssignedDentist] = useState("Dr. Elena Martinez")

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(session, clinicId),
    enabled: Boolean(session && clinicId),
  })

  const filtered = patients.filter(
    (p) =>
      p.fullName.toLowerCase().includes(search.toLowerCase()) ||
      p.patientCode.toLowerCase().includes(search.toLowerCase())
  )

  async function handleCreatePatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!clinicId || !fullName.trim() || !phone.trim()) return
    await clinicApiService.createPatient(session, clinicId, {
      fullName,
      phone,
      email,
      dateOfBirth,
      assignedDentist,
    })
    setFullName("")
    setPhone("")
    setEmail("")
    setDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "patients"],
    })
  }

  return (
    <ProtectedRouteGuard requiredPermission="patients:read" requireClinicSelection>
      <DashboardShell
        title="Patient Directory"
        subtitle={`Tenant-isolated patient records for ${activeClinic?.name ?? "Clinic"}`}
        actions={
          canWrite ? (
            <Button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
            >
              <UserPlus className="size-4" />
              <span>Register Patient</span>
            </Button>
          ) : null
        }
      >
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="flex flex-col gap-3 px-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base font-semibold text-[#16324F]">
              Registered Patients ({filtered.length})
            </CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-[#64748B]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or patient code..."
                className="h-9 border-[#E2E8F0] bg-white pl-9 text-sm"
              />
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto px-6">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                  <th className="py-3 pr-4">Code</th>
                  <th className="py-3 pr-4">Patient</th>
                  <th className="py-3 pr-4">Contact</th>
                  <th className="py-3 pr-4">Assigned Dentist</th>
                  <th className="py-3 pr-4">Last Visit</th>
                  <th className="py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((patient) => (
                  <tr key={patient.id}>
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#087E8B]">
                      {patient.patientCode}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-[#16324F]">
                        {patient.fullName}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        DOB: {patient.dateOfBirth}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                      <p>{patient.phone}</p>
                      <p>{patient.email}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#16324F]">
                      {patient.assignedDentist}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                      {patient.lastVisit}
                    </td>
                    <td className="py-3.5 text-right">
                      <Badge
                        variant={patient.status === "ACTIVE" ? "default" : "outline"}
                      >
                        {patient.status}
                      </Badge>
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
                Register New Patient
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Only authorized clinic staff can register patients in{" "}
                {activeClinic?.name}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreatePatient} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="pat-name">Full Name *</Label>
                <Input
                  id="pat-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pat-phone">Phone *</Label>
                  <Input
                    id="pat-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pat-dob">Date of Birth</Label>
                  <Input
                    id="pat-dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pat-email">Email</Label>
                <Input
                  id="pat-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pat-dentist">Assigned Dentist</Label>
                <Input
                  id="pat-dentist"
                  value={assignedDentist}
                  onChange={(e) => setAssignedDentist(e.target.value)}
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
                  Save Patient
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
