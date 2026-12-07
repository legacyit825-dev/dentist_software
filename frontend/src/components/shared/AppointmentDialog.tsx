"use client"

import { useState, type FormEvent } from "react"
import { Calendar, CheckCircle2, Info } from "lucide-react"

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
import { CLINIC_INFO, DENTAL_SERVICES, DENTISTS } from "@/data/clinicData"

interface AppointmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialService?: string
  initialDoctor?: string
}

interface AppointmentFormState {
  fullName: string
  phone: string
  email: string
  service: string
  doctor: string
  preferredDate: string
  notes: string
}

interface AppointmentDialogBodyProps {
  initialService: string
  initialDoctor: string
  onClose: () => void
}

function AppointmentDialogBody({
  initialService,
  initialDoctor,
  onClose,
}: AppointmentDialogBodyProps) {
  const [formState, setFormState] = useState<AppointmentFormState>({
    fullName: "",
    phone: "",
    email: "",
    service: initialService || DENTAL_SERVICES[0].title,
    doctor: initialDoctor || "No preference",
    preferredDate: "",
    notes: "",
  })
  const [submitted, setSubmitted] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!formState.fullName.trim() || !formState.phone.trim() || !formState.email.trim()) {
      setErrorMessage("Please enter your full name, phone number, and email address.")
      return
    }
    setErrorMessage("")
    // Backend integration point: POST appointment request payload to the clinic scheduling API.
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="mt-2 space-y-4">
        <div className="rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5] p-4 text-[#16324F]">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#087E8B]" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">Appointment details captured</p>
              <p className="text-[#16324F]/85">
                Thank you, {formState.fullName}. Your request for{" "}
                <span className="font-medium">{formState.service}</span>
                {formState.preferredDate ? ` on ${formState.preferredDate}` : ""} is ready
                to be dispatched.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
          <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
          <span>
            Frontend preview only: connect this form to the clinic scheduling API endpoint
            to store and confirm patient bookings. You can also call{" "}
            <strong className="text-[#16324F]">{CLINIC_INFO.phone}</strong>.
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            className="border-[#E2E8F0] text-[#16324F]"
            onClick={() => setSubmitted(false)}
          >
            Edit Details
          </Button>
          <Button
            type="button"
            className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
            onClick={onClose}
          >
            Done
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-4" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="appt-name" className="text-[#16324F]">
            Full Name *
          </Label>
          <Input
            id="appt-name"
            placeholder="Jane Doe"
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
            Phone Number *
          </Label>
          <Input
            id="appt-phone"
            type="tel"
            placeholder="(555) 123-4567"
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
            Email Address *
          </Label>
          <Input
            id="appt-email"
            type="email"
            placeholder="jane@example.com"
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
            Preferred Date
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
            Dental Service
          </Label>
          <select
            id="appt-service"
            value={formState.service}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, service: e.target.value }))
            }
            className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B] focus-visible:ring-3 focus-visible:ring-[#087E8B]/20"
          >
            {DENTAL_SERVICES.map((service) => (
              <option key={service.id} value={service.title}>
                {service.title}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="appt-doctor" className="text-[#16324F]">
            Preferred Dentist
          </Label>
          <select
            id="appt-doctor"
            value={formState.doctor}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, doctor: e.target.value }))
            }
            className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B] focus-visible:ring-3 focus-visible:ring-[#087E8B]/20"
          >
            <option value="No preference">No preference</option>
            {DENTISTS.map((dentist) => (
              <option key={dentist.id} value={dentist.name}>
                {dentist.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="appt-notes" className="text-[#16324F]">
          Notes or Symptoms (Optional)
        </Label>
        <Textarea
          id="appt-notes"
          rows={3}
          placeholder="Share any dental concerns, preferred time of day, or insurance details..."
          value={formState.notes}
          onChange={(e) =>
            setFormState((prev) => ({ ...prev, notes: e.target.value }))
          }
          className="border-[#E2E8F0] bg-white text-[#16324F]"
        />
      </div>

      {errorMessage ? (
        <p
          className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-[#64748B]">
          Requires scheduling API integration for live submission.
        </span>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="border-[#E2E8F0] text-[#16324F]"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="bg-[#087E8B] px-4 text-white hover:bg-[#087E8B]/90"
          >
            Submit Request
          </Button>
        </div>
      </div>
    </form>
  )
}

export function AppointmentDialog({
  open,
  onOpenChange,
  initialService = "",
  initialDoctor = "",
}: AppointmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white border border-[#E2E8F0] p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold text-[#16324F]">
            <Calendar className="size-5 text-[#087E8B]" />
            Request an Appointment
          </DialogTitle>
          <DialogDescription className="text-sm text-[#64748B]">
            Select your preferred treatment and date. Our front-desk team confirms all
            appointment times directly.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <AppointmentDialogBody
            key={`${initialService}-${initialDoctor}`}
            initialService={initialService}
            initialDoctor={initialDoctor}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
