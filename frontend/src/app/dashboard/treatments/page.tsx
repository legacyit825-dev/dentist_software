"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Grid2x2, Plus, Power } from "lucide-react"
import { useTranslations } from "next-intl"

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
  const t = useTranslations("DashboardPages.treatments")
  const tOdont = useTranslations("DashboardPages.odontogram")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")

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
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/treatment-plans">
              <Button
                type="button"
                variant="outline"
                className="h-9 border-[#E2E8F0] bg-white px-3.5 text-xs font-medium text-[#16324F] hover:bg-[#F8FAFC]"
              >
                <Grid2x2 className="size-4 text-[#087E8B]" />
                <span>{tOdont("openChartBtn")}</span>
              </Button>
            </Link>
            <Button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
            >
              <Plus className="size-4" />
              <span>{t("addBtn")}</span>
            </Button>
          </div>
        }
      >
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
          <CardHeader className="px-6 pb-3">
            <CardTitle className="text-base font-semibold text-[#16324F]">
              {t("catalogTitle", { count: services.length })}
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto px-6">
            {services.length === 0 ? (
              <p className="text-sm text-[#64748B]">{t("empty")}</p>
            ) : (
              <table className="w-full min-w-[660px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-3 pr-4">{t("serviceName")}</th>
                    <th className="py-3 pr-4">{t("description")}</th>
                    <th className="py-3 pr-4">{t("duration")}</th>
                    <th className="py-3 pr-4">{t("price")}</th>
                    <th className="py-3 pr-4">{tCommon("status")}</th>
                    <th className="py-3 text-right">{tCommon("action")}</th>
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
                        {t("minSuffix", { minutes: svc.duration_minutes })}
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-[#16324F]">
                        ${svc.price}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={svc.is_active ? "default" : "outline"}>
                          {svc.is_active
                            ? tCommon("active")
                            : tCommon("archived")}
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
                          <span>
                            {svc.is_active ? t("disable") : t("enable")}
                          </span>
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
                {t("dialogTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {t("dialogDesc", { name: clinicName })}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateService} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="svc-name">{t("serviceRequired")}</Label>
                <Input
                  id="svc-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ceramic Crown Placement"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="svc-desc">{t("description")}</Label>
                <Input
                  id="svc-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="svc-price">{t("priceLabel")}</Label>
                  <Input
                    id="svc-price"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="svc-duration">{t("durationLabelMinutes")}</Label>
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
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  {t("saveServiceBtn")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
