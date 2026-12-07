"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

import { AppointmentDialog } from "@/components/shared/AppointmentDialog"
import { LegalDialog, type LegalDocType } from "@/components/shared/LegalDialog"
import { ServiceDetailDialog } from "@/components/shared/ServiceDetailDialog"
import type { DentalService } from "@/data/clinicData"

interface OpenAppointmentOptions {
  serviceTitle?: string
  doctorName?: string
}

interface ClinicModalContextValue {
  openAppointment: (options?: OpenAppointmentOptions) => void
  openServiceDetail: (service: DentalService) => void
  openLegal: (docType: Exclude<LegalDocType, null>) => void
}

const ClinicModalContext = createContext<ClinicModalContextValue | null>(null)

export function ClinicModalProvider({ children }: { children: ReactNode }) {
  const [appointmentOpen, setAppointmentOpen] = useState(false)
  const [selectedServiceTitle, setSelectedServiceTitle] = useState("")
  const [selectedDoctorName, setSelectedDoctorName] = useState("")
  const [activeServiceDetail, setActiveServiceDetail] =
    useState<DentalService | null>(null)
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null)

  function openAppointment(options?: OpenAppointmentOptions) {
    setSelectedServiceTitle(options?.serviceTitle ?? "")
    setSelectedDoctorName(options?.doctorName ?? "")
    setAppointmentOpen(true)
  }

  function openServiceDetail(service: DentalService) {
    setActiveServiceDetail(service)
  }

  function openLegal(docType: Exclude<LegalDocType, null>) {
    setLegalDoc(docType)
  }

  return (
    <ClinicModalContext.Provider
      value={{ openAppointment, openServiceDetail, openLegal }}
    >
      {children}

      <AppointmentDialog
        open={appointmentOpen}
        onOpenChange={setAppointmentOpen}
        initialService={selectedServiceTitle}
        initialDoctor={selectedDoctorName}
      />

      <ServiceDetailDialog
        service={activeServiceDetail}
        onClose={() => setActiveServiceDetail(null)}
        onBookService={(serviceTitle) => openAppointment({ serviceTitle })}
      />

      <LegalDialog docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </ClinicModalContext.Provider>
  )
}

export function useClinicModal() {
  const context = useContext(ClinicModalContext)
  if (!context) {
    throw new Error("useClinicModal must be used within a ClinicModalProvider")
  }
  return context
}
