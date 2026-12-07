"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CLINIC_INFO } from "@/data/clinicData"

export type LegalDocType = "privacy" | "terms" | null

interface LegalDialogProps {
  docType: LegalDocType
  onClose: () => void
}

export function LegalDialog({ docType, onClose }: LegalDialogProps) {
  const isPrivacy = docType === "privacy"

  return (
    <Dialog open={Boolean(docType)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-white border border-[#E2E8F0] p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-[#16324F]">
            {isPrivacy ? "Privacy Policy" : "Terms & Conditions"}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#64748B]">
            {CLINIC_INFO.name} — Patient Information Notice
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-3 text-sm leading-relaxed text-[#64748B]">
          {isPrivacy ? (
            <>
              <p>
                {CLINIC_INFO.name} respects patient privacy and handles all personal and
                health-related inquiries in accordance with applicable healthcare privacy
                standards.
              </p>
              <p>
                Contact details and appointment preferences submitted through this website
                are used solely to coordinate dental consultations and respond to patient
                questions once connected to the clinic management backend.
              </p>
            </>
          ) : (
            <>
              <p>
                Information presented on this website is intended for general patient
                education and appointment inquiry purposes and does not replace an
                in-person dental examination or clinical diagnosis.
              </p>
              <p>
                Appointment times requested online are subject to front-desk verification
                and availability. For dental emergencies, please contact the clinic
                directly by telephone at {CLINIC_INFO.phone}.
              </p>
            </>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <Button
            type="button"
            className="bg-[#087E8B] px-4 text-white hover:bg-[#087E8B]/90"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
