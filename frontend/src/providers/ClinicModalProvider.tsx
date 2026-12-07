"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

import { AppointmentDialog } from "@/components/shared/AppointmentDialog"
import { LegalDialog, type LegalDocType } from "@/components/shared/LegalDialog"
import { ServiceDetailDialog } from "@/components/shared/ServiceDetailDialog"
import type { DentistId, ServiceId } from "@/data/clinicData"

interface OpenAppointmentOptions {
  serviceId?: ServiceId
  doctorId?: DentistId
}

interface ClinicModalContextValue {
  openAppointment: (options?: OpenAppointmentOptions) => void
  openServiceDetail: (serviceId: ServiceId) => void
  openLegal: (docType: Exclude<LegalDocType, null>) => void
}

const ClinicModalContext = createContext<ClinicModalContextValue | null>(null)

export function ClinicModalProvider({ children }: { children: ReactNode }) {
  const [appointmentOpen, setAppointmentOpen] = useState(false)
  const [selectedServiceId, setSelectedServiceId] = useState<ServiceId | "">("")
  const [selectedDoctorId, setSelectedDoctorId] = useState<DentistId | "">("")
  const [activeServiceId, setActiveServiceId] = useState<ServiceId | null>(null)
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null)

  function openAppointment(options?: OpenAppointmentOptions) {
    setSelectedServiceId(options?.serviceId ?? "")
    setSelectedDoctorId(options?.doctorId ?? "")
    setAppointmentOpen(true)
  }

  function openServiceDetail(serviceId: ServiceId) {
    setActiveServiceId(serviceId)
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
        initialServiceId={selectedServiceId}
        initialDoctorId={selectedDoctorId}
      />

      <ServiceDetailDialog
        serviceId={activeServiceId}
        onClose={() => setActiveServiceId(null)}
        onBookService={(serviceId) => openAppointment({ serviceId })}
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
