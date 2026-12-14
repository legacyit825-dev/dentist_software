"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Power } from "lucide-react"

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
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type DjangoServiceDto,
} from "@/services/clinicApiService"

export default function ClinicTreatmentsPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""

  const [dialogOpen, setDialogOpen] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [price, setPrice] = useState("250.00")
  const [durationMinutes, setDurationMinutes] = useState("45")

  const { data: services = [] } = useQuery({
    queryKey: ["clinic", clinicId, "services"],
    queryFn: () => clinicApiService.getServices(),
    enabled: Boolean(session && clinicId),
  })

  async function handleCreateService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) return

    await clinicApiService.createService({
      name: name.trim(),
      description: description.trim(),
      price: price.trim() || "0.00",
      duration_minutes: Number(durationMinutes) || 30,
    })

    setName("")
    setDescription("")
    setDialogOpen(false)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "services"],
    })
  }

  async function handleToggle(service: DjangoServiceDto) {
    await clinicApiService.updateService(service.id, {
      is_active: !service.is_active,
    })
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "services"],
    })
  }

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="treatments:manage"
      requireClinicSelection
    >
      <DashboardShell
        title="Clinic Services & Treatments"
        subtitle={`Manage procedures and pricing (/v1/services/) for ${activeClinic?.name ?? "Clinic"}`}
        actions={
          <Button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
          >
            <Plus className="size-4" />
            <span>Add Service</span>
          </Button>
        }
      >
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="px-6 pb-3">
            <CardTitle className="text-base font-semibold text-[#16324F]">
              Clinic Service Catalog ({services.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto px-6">
            {services.length === 0 ? (
              <p className="text-sm text-[#64748B]">No services configured yet.</p>
            ) : (
              <table className="w-full min-w-[660px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-3 pr-4">Service Name</th>
                    <th className="py-3 pr-4">Description</th>
                    <th className="py-3 pr-4">Duration</th>
                    <th className="py-3 pr-4">Price</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {services.map((svc) => (
                    <tr key={svc.id}>
                      <td className="py-3.5 pr-4 font-semibold text-[#16324F]">
                        {svc.name}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                        {svc.description || "—"}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                        {svc.duration_minutes} min
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-[#16324F]">
                        ${svc.price}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={svc.is_active ? "default" : "outline"}>
                          {svc.is_active ? "ACTIVE" : "ARCHIVED"}
                        </Badge>
                      </td>
                      <td className="py-3.5 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void handleToggle(svc)}
                          className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                        >
                          <Power className="size-3.5 text-[#087E8B]" />
                          <span>{svc.is_active ? "Disable" : "Enable"}</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Add Clinic Service
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Saves via `POST /v1/services/` in {activeClinic?.name}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateService} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="svc-name">Service Name *</Label>
                <Input
                  id="svc-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ceramic Crown Placement"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="svc-desc">Description</Label>
                <Input
                  id="svc-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="svc-price">Price (USD)</Label>
                  <Input
                    id="svc-price"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="svc-duration">Duration (min)</Label>
                  <Input
                    id="svc-duration"
                    type="number"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                  />
                </div>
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
                  Save Service
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
