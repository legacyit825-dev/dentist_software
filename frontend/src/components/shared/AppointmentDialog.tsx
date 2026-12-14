"use client"

import { useState, type FormEvent } from "react"
import { Calendar, Info } from "lucide-react"
import { useTranslations } from "next-intl"

import { Reveal } from "@/components/animations/Reveal"
import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { Button } from "@/components/ui/button"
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
import {
  CLINIC_INFO,
  DENTAL_SERVICES,
  DENTISTS,
  type DentistId,
  type ServiceId,
} from "@/data/clinicData"

interface AppointmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialServiceId?: ServiceId | ""
  initialDoctorId?: DentistId | ""
}

interface AppointmentFormState {
  fullName: string
  phone: string
  email: string
  serviceId: ServiceId
  doctorId: DentistId | "none"
  preferredDate: string
  notes: string
}

interface AppointmentDialogBodyProps {
  initialServiceId: ServiceId | ""
  initialDoctorId: DentistId | ""
  onClose: () => void
}

function AppointmentDialogBody({
  initialServiceId,
  initialDoctorId,
  onClose,
}: AppointmentDialogBodyProps) {
  const t = useTranslations("AppointmentDialog")
  const tServices = useTranslations("Services")
  const tDentists = useTranslations("Dentists")

  const [formState, setFormState] = useState<AppointmentFormState>({
    fullName: "",
    phone: "",
    email: "",
    serviceId: initialServiceId || DENTAL_SERVICES[0].id,
    doctorId: initialDoctorId || "none",
    preferredDate: "",
    notes: "",
  })
  const [submitted, setSubmitted] = useState(false)
  const [hasError, setHasError] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!formState.fullName.trim() || !formState.phone.trim() || !formState.email.trim()) {
      setHasError(true)
      return
    }
    setHasError(false)
    // Backend integration point: POST appointment request payload to the clinic scheduling API.
    setSubmitted(true)
  }

  const selectedServiceTitle = tServices(`items.${formState.serviceId}.title`)

  if (submitted) {
    return (
      <Reveal immediate distance={10} duration={0.35} className="mt-2 space-y-4">
        <div className="rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5] p-4 text-[#16324F]">
          <div className="flex items-start gap-3">
            <SuccessCheckmark className="mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">{t("successTitle")}</p>
              <p className="text-[#16324F]/85">
                {formState.preferredDate
                  ? t("successBodyWithDate", {
                      name: formState.fullName,
                      service: selectedServiceTitle,
                      date: formState.preferredDate,
                    })
                  : t("successBody", {
                      name: formState.fullName,
                      service: selectedServiceTitle,
                    })}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
          <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
          <span>{t("successBackendNote", { phone: CLINIC_INFO.phone })}</span>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            className="border-[#E2E8F0] text-[#16324F]"
            onClick={() => setSubmitted(false)}
          >
            {t("editDetails")}
          </Button>
          <Button
            type="button"
            className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
            onClick={onClose}
          >
            {t("done")}
          </Button>
        </div>
      </Reveal>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-4" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="appt-name" className="text-[#16324F]">
            {t("fullNameLabel")}
          </Label>
          <Input
            id="appt-name"
            placeholder={t("fullNamePlaceholder")}
            value={formState.fullName}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, fullName: e.target.value }))
            }
            className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="appt-phone" className="text-[#16324F]">
            {t("phoneLabel")}
          </Label>
          <Input
            id="appt-phone"
            type="tel"
            placeholder={t("phonePlaceholder")}
            value={formState.phone}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, phone: e.target.value }))
            }
            className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="appt-email" className="text-[#16324F]">
            {t("emailLabel")}
          </Label>
          <Input
            id="appt-email"
            type="email"
            placeholder={t("emailPlaceholder")}
            value={formState.email}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, email: e.target.value }))
            }
            className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="appt-date" className="text-[#16324F]">
            {t("dateLabel")}
          </Label>
          <Input
            id="appt-date"
            type="date"
            value={formState.preferredDate}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, preferredDate: e.target.value }))
            }
            className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="appt-service" className="text-[#16324F]">
            {t("serviceLabel")}
          </Label>
          <select
            id="appt-service"
            value={formState.serviceId}
            onChange={(e) =>
              setFormState((prev) => ({
                ...prev,
                serviceId: e.target.value as ServiceId,
              }))
            }
            className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B] focus-visible:ring-3 focus-visible:ring-[#087E8B]/20"
          >
            {DENTAL_SERVICES.map((service) => (
              <option key={service.id} value={service.id}>
                {tServices(`items.${service.id}.title`)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="appt-doctor" className="text-[#16324F]">
            {t("doctorLabel")}
          </Label>
          <select
            id="appt-doctor"
            value={formState.doctorId}
            onChange={(e) =>
              setFormState((prev) => ({
                ...prev,
                doctorId: e.target.value as DentistId | "none",
              }))
            }
            className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B] focus-visible:ring-3 focus-visible:ring-[#087E8B]/20"
          >
            <option value="none">{t("noPreference")}</option>
            {DENTISTS.map((dentist) => (
              <option key={dentist.id} value={dentist.id}>
                {tDentists(`items.${dentist.id}.name`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="appt-notes" className="text-[#16324F]">
          {t("notesLabel")}
        </Label>
        <Textarea
          id="appt-notes"
          rows={3}
          placeholder={t("notesPlaceholder")}
          value={formState.notes}
          onChange={(e) =>
            setFormState((prev) => ({ ...prev, notes: e.target.value }))
          }
          className="border-[#E2E8F0] bg-white text-[#16324F]"
        />
      </div>

      {hasError ? (
        <p
          className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
          role="alert"
        >
          {t("validationError")}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-[#64748B]">{t("backendHint")}</span>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="border-[#E2E8F0] text-[#16324F]"
            onClick={onClose}
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            className="bg-[#087E8B] px-4 text-white hover:bg-[#087E8B]/90"
          >
            {t("submit")}
          </Button>
        </div>
      </div>
    </form>
  )
}

export function AppointmentDialog({
  open,
  onOpenChange,
  initialServiceId = "",
  initialDoctorId = "",
}: AppointmentDialogProps) {
  const t = useTranslations("AppointmentDialog")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white border border-[#E2E8F0] p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold text-[#16324F]">
            <Calendar className="size-5 text-[#087E8B]" />
            {t("title")}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#64748B]">
            {t("description")}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <AppointmentDialogBody
            key={`${initialServiceId}-${initialDoctorId}`}
            initialServiceId={initialServiceId}
            initialDoctorId={initialDoctorId}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
