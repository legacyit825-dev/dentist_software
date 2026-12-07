"use client"

import { useTranslations } from "next-intl"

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
  const t = useTranslations("LegalDialog")
  const tBrand = useTranslations("Brand")

  const isPrivacy = docType === "privacy"
  const clinicName = tBrand("name")

  return (
    <Dialog open={Boolean(docType)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-white border border-[#E2E8F0] p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-[#16324F]">
            {isPrivacy ? t("privacyTitle") : t("termsTitle")}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#64748B]">
            {t("subtitle", { clinicName })}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-3 text-sm leading-relaxed text-[#64748B]">
          {isPrivacy ? (
            <>
              <p>{t("privacyBody1", { clinicName })}</p>
              <p>{t("privacyBody2")}</p>
            </>
          ) : (
            <>
              <p>{t("termsBody1")}</p>
              <p>{t("termsBody2", { phone: CLINIC_INFO.phone })}</p>
            </>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <Button
            type="button"
            className="bg-[#087E8B] px-4 text-white hover:bg-[#087E8B]/90"
            onClick={onClose}
          >
            {t("close")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
