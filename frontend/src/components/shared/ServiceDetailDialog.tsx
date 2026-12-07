"use client"

import { CheckCircle2, Clock } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { DentalService } from "@/data/clinicData"

interface ServiceDetailDialogProps {
  service: DentalService | null
  onClose: () => void
  onBookService: (serviceTitle: string) => void
}

export function ServiceDetailDialog({
  service,
  onClose,
  onBookService,
}: ServiceDetailDialogProps) {
  return (
    <Dialog open={Boolean(service)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-white border border-[#E2E8F0] p-6">
        {service ? (
          <>
            <DialogHeader>
              <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
                <Clock className="size-3.5" />
                Typical Visit: {service.duration}
              </div>
              <DialogTitle className="text-xl font-semibold text-[#16324F]">
                {service.title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-[#64748B]">
                {service.fullDescription}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h4 className="mb-2.5 text-xs font-semibold tracking-wider text-[#16324F] uppercase">
                What to Expect
              </h4>
              <ul className="space-y-2">
                {service.highlights.map((item) => (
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
                Close
              </Button>
              <Button
                type="button"
                className="bg-[#087E8B] px-4 text-white hover:bg-[#087E8B]/90"
                onClick={() => {
                  const title = service.title
                  onClose()
                  onBookService(title)
                }}
              >
                Book {service.title}
              </Button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
