"use client"

import { CheckCircle2, Clock } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { ServiceId } from "@/data/clinicData"

interface ServiceDetailDialogProps {
  serviceId: ServiceId | null
  onClose: () => void
  onBookService: (serviceId: ServiceId) => void
}

export function ServiceDetailDialog({
  serviceId,
  onClose,
  onBookService,
}: ServiceDetailDialogProps) {
  const t = useTranslations("Services")

  const serviceTitle = serviceId ? t(`items.${serviceId}.title`) : ""
  const serviceDuration = serviceId ? t(`items.${serviceId}.duration`) : ""
  const highlights = serviceId
    ? [
        t(`items.${serviceId}.highlight1`),
        t(`items.${serviceId}.highlight2`),
        t(`items.${serviceId}.highlight3`),
      ]
    : []

  return (
    <Dialog open={Boolean(serviceId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-white border border-[#E2E8F0] p-6">
        {serviceId ? (
          <>
            <DialogHeader>
              <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
                <Clock className="size-3.5" />
                {t("typicalVisit", { duration: serviceDuration })}
              </div>
              <DialogTitle className="text-xl font-semibold text-[#16324F]">
                {serviceTitle}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-[#64748B]">
                {t(`items.${serviceId}.fullDescription`)}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h4 className="mb-2.5 text-xs font-semibold tracking-wider text-[#16324F] uppercase">
                {t("whatToExpect")}
              </h4>
              <ul className="space-y-2">
                {highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[#16324F]"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-[#E2E8F0] text-[#16324F]"
                onClick={onClose}
              >
                {t("close")}
              </Button>
              <Button
                type="button"
                className="bg-[#087E8B] px-4 text-white hover:bg-[#087E8B]/90"
                onClick={() => {
                  const id = serviceId
                  onClose()
                  onBookService(id)
                }}
              >
                {t("bookService", { service: serviceTitle })}
              </Button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
