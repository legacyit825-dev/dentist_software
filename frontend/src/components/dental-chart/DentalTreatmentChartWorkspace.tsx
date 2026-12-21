"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, Stethoscope, User } from "lucide-react"
import { useTranslations } from "next-intl"

import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { OdontogramChart } from "@/components/dental-chart/OdontogramChart"
import { ToothDetailsPanel } from "@/components/dental-chart/ToothDetailsPanel"
import { TreatmentAssignmentPanel } from "@/components/dental-chart/TreatmentAssignmentPanel"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { hasPermission } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type DjangoTreatmentDto,
  type DjangoTreatmentStatus,
} from "@/services/clinicApiService"

export function DentalTreatmentChartWorkspace() {
  const t = useTranslations("DashboardPages.odontogram")
  const tCommon = useTranslations("DashboardPages.common")
  const searchParams = useSearchParams()
  const queryPatientId = searchParams.get("patientId") ?? ""

  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const role = session?.activeRole

  const canClinicalRead = hasPermission(role, "clinical:read", activeClinic)
  const canClinicalWrite = hasPermission(role, "clinical:write", activeClinic)
  const canWriteTreatments = hasPermission(
    role,
    "treatment_plans:write",
    activeClinic
  )
  const canManageStaff = hasPermission(role, "clinic:manage_staff", activeClinic)
  const canWriteBilling = hasPermission(role, "billing:write", activeClinic)

  const [manualPatientId, setManualPatientId] = useState("")
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([])
  const [focusedTooth, setFocusedTooth] = useState<number | null>(null)
  const [multiSelectMode, setMultiSelectMode] = useState(false)
  const [editingTreatment, setEditingTreatment] =
    useState<DjangoTreatmentDto | null>(null)
  const [lastCreatedInvoiceNumber, setLastCreatedInvoiceNumber] = useState("")
  const [notice, setNotice] = useState("")
  const [errorMessage, setErrorMessage] = useState("")

  const { data: patients = [], isLoading: patientsLoading } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const { data: services = [] } = useQuery({
    queryKey: ["clinic", clinicId, "services"],
    queryFn: () => clinicApiService.getServices(),
    enabled: Boolean(session && clinicId),
  })

  const { data: staffList = [] } = useQuery({
    queryKey: ["clinic", clinicId, "staff"],
    queryFn: () => clinicApiService.getStaff(),
    enabled: Boolean(session && clinicId && canManageStaff),
  })

  const activePatientId =
    manualPatientId ||
    (queryPatientId && patients.some((p) => String(p.id) === queryPatientId)
      ? queryPatientId
      : patients[0]
        ? String(patients[0].id)
        : "")

  const numericPatientId = activePatientId ? Number(activePatientId) : null
  const activePatient =
    patients.find((p) => p.id === numericPatientId) ?? null

  const {
    data: patientToothRecords = [],
    isLoading: toothRecordsLoading,
  } = useQuery({
    queryKey: ["clinic", clinicId, "tooth-records", numericPatientId],
    queryFn: () =>
      clinicApiService.getToothRecords({ patient: numericPatientId! }),
    enabled: Boolean(session && clinicId && numericPatientId && canClinicalRead),
  })

  const { data: patientTreatments = [], isLoading: treatmentsLoading } =
    useQuery({
      queryKey: ["clinic", clinicId, "treatments", "patient", numericPatientId],
      queryFn: () =>
        clinicApiService.getTreatments({ patient: numericPatientId! }),
      enabled: Boolean(session && clinicId && numericPatientId),
    })

  const { data: patientVisits = [] } = useQuery({
    queryKey: ["clinic", clinicId, "visits", numericPatientId],
    queryFn: () =>
      clinicApiService.getVisits({ patient: numericPatientId! }),
    enabled: Boolean(session && clinicId && numericPatientId && canClinicalRead),
  })

  const { data: patientFollowUps = [] } = useQuery({
    queryKey: ["clinic", clinicId, "follow-ups", numericPatientId],
    queryFn: () => clinicApiService.getFollowUps(),
    enabled: Boolean(session && clinicId && numericPatientId),
    select: (all) => all.filter((fu) => fu.patient === numericPatientId),
  })

  const { data: medicalHistory = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patient-history", numericPatientId],
    queryFn: () => clinicApiService.getPatientMedicalHistory(numericPatientId!),
    enabled: Boolean(session && clinicId && numericPatientId && canClinicalRead),
  })

  async function invalidateClinicalCaches() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "tooth-records"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "treatments"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "follow-ups"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "dashboard-summary"],
      }),
    ])
  }

  const saveConditionMutation = useMutation({
    mutationFn: async (input: {
      toothNumbers: number[]
      condition: string
      surface: string | null
      visitId: number | null
      notes: string
    }) => {
      if (!numericPatientId) return []
      return Promise.all(
        input.toothNumbers.map((num) =>
          clinicApiService.createToothRecord({
            patient: numericPatientId,
            visit: input.visitId,
            tooth_number: String(num),
            surface: input.surface,
            condition: input.condition,
            notes: input.notes,
          })
        )
      )
    },
    onSuccess: async (_created, vars) => {
      setErrorMessage("")
      setNotice(
        t("noticeConditionSaved", { teeth: vars.toothNumbers.join(", #") })
      )
      await invalidateClinicalCaches()
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not save tooth condition."
      )
    },
  })

  const deleteToothRecordMutation = useMutation({
    mutationFn: clinicApiService.deleteToothRecord,
    onSuccess: async () => {
      setErrorMessage("")
      setNotice(t("noticeFindingRemoved"))
      await invalidateClinicalCaches()
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not remove tooth record."
      )
    },
  })

  const createTreatmentsMutation = useMutation({
    mutationFn: async (input: {
      toothNumbers: number[]
      serviceId: number
      dentistId: number
      visitId: number | null
      status: DjangoTreatmentStatus
      cost: string
      plannedOn: string
      notes: string
      followupAdvice: string
    }) => {
      if (!numericPatientId) return []
      return Promise.all(
        input.toothNumbers.map((num) =>
          clinicApiService.createTreatment({
            patient: numericPatientId,
            service: input.serviceId,
            dentist: input.dentistId,
            visit: input.visitId,
            tooth_number: String(num),
            status: input.status,
            cost: input.cost,
            planned_on: input.plannedOn,
            notes: input.notes,
            followup_advice: input.followupAdvice,
          })
        )
      )
    },
    onSuccess: async (_created, vars) => {
      setErrorMessage("")
      setNotice(t("noticePlanSaved", { count: vars.toothNumbers.length }))
      await invalidateClinicalCaches()
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not save treatment plan."
      )
    },
  })

  const updateTreatmentMutation = useMutation({
    mutationFn: ({
      treatmentId,
      updates,
    }: {
      treatmentId: number
      updates: Parameters<typeof clinicApiService.updateTreatment>[1]
    }) => clinicApiService.updateTreatment(treatmentId, updates),
    onSuccess: async () => {
      setErrorMessage("")
      setEditingTreatment(null)
      setNotice(t("noticeTreatmentUpdated"))
      await invalidateClinicalCaches()
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update treatment."
      )
    },
  })

  const deleteTreatmentMutation = useMutation({
    mutationFn: clinicApiService.deleteTreatment,
    onSuccess: async () => {
      setErrorMessage("")
      setEditingTreatment(null)
      setNotice(t("noticeTreatmentRemoved"))
      await invalidateClinicalCaches()
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not remove treatment."
      )
    },
  })

  const createInvoiceFromPlanMutation = useMutation({
    mutationFn: async (itemsToBill: DjangoTreatmentDto[]) => {
      if (!numericPatientId || itemsToBill.length === 0) {
        throw new Error(t("noBillableTreatments"))
      }
      const created = await clinicApiService.createInvoice({
        patient: numericPatientId,
        items: itemsToBill.map((tx) => ({
          treatment: tx.id,
          service: tx.service,
          quantity: 1,
          unit_price: tx.cost,
        })),
      })
      return clinicApiService.issueInvoice(created.id)
    },
    onSuccess: async (invoice, itemsToBill) => {
      setErrorMessage("")
      setLastCreatedInvoiceNumber(invoice.invoice_number)
      setNotice(
        t("invoiceCreatedNotice", {
          number: invoice.invoice_number,
          total: `$${invoice.total}`,
          count: itemsToBill.length,
        })
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["clinic", clinicId, "invoices"] }),
        queryClient.invalidateQueries({
          queryKey: ["clinic", clinicId, "dashboard-summary"],
        }),
      ])
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not create invoice."
      )
    },
  })

  const createFollowUpMutation = useMutation({
    mutationFn: async (input: {
      visitId: number | null
      suggestedDate: string
      reason: string
    }) => {
      if (!numericPatientId) {
        throw new Error("Patient is required.")
      }
      return clinicApiService.createFollowUp({
        patient: numericPatientId,
        visit: input.visitId,
        suggested_date: input.suggestedDate,
        reason: input.reason,
      })
    },
    onSuccess: async (created) => {
      setErrorMessage("")
      setNotice(t("followUpCreatedNotice", { date: created.suggested_date }))
      await invalidateClinicalCaches()
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not schedule follow-up."
      )
    },
  })

  function handlePatientChange(nextPatientId: string) {
    setManualPatientId(nextPatientId)
    setSelectedTeeth([])
    setFocusedTooth(null)
    setEditingTreatment(null)
    setLastCreatedInvoiceNumber("")
    setNotice("")
    setErrorMessage("")
  }

  function handleToothClick(toothNumber: number) {
    if (multiSelectMode) {
      setSelectedTeeth((prev) => {
        if (prev.includes(toothNumber)) {
          const next = prev.filter((n) => n !== toothNumber)
          if (focusedTooth === toothNumber) {
            setFocusedTooth(next[next.length - 1] ?? null)
          }
          return next
        }
        setFocusedTooth(toothNumber)
        return [...prev, toothNumber].sort((a, b) => a - b)
      })
    } else {
      setSelectedTeeth([toothNumber])
      setFocusedTooth(toothNumber)
    }
  }

  const isBusy =
    saveConditionMutation.isPending ||
    deleteToothRecordMutation.isPending ||
    createTreatmentsMutation.isPending ||
    updateTreatmentMutation.isPending ||
    deleteTreatmentMutation.isPending

  const chartLoading =
    patientsLoading ||
    (Boolean(numericPatientId) && (toothRecordsLoading || treatmentsLoading))

  return (
    <div className="space-y-5">
      {/* 1. Patient Information Header */}
      <Card className="rounded-xl border border-[#E2E8F0] bg-white py-4 ring-0">
        <CardContent className="flex flex-col gap-4 px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
              <User className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <label
                htmlFor="odont-patient-select"
                className="block text-[11px] font-semibold tracking-wider text-[#64748B] uppercase"
              >
                {t("patientHeaderLabel")}
              </label>
              {patients.length === 0 && !patientsLoading ? (
                <p className="text-xs text-[#64748B]">{t("noPatientsMessage")}</p>
              ) : (
                <select
                  id="odont-patient-select"
                  value={activePatientId}
                  onChange={(e) => handlePatientChange(e.target.value)}
                  className="h-9 w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm font-semibold text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                >
                  <option value="">{t("selectPatientPlaceholder")}</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.first_name} {p.last_name} ({p.patient_code})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {activePatient ? (
            <div className="flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] pt-3 text-xs lg:border-t-0 lg:pt-0">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5">
                <span className="font-mono font-semibold text-[#087E8B]">
                  {activePatient.patient_code}
                </span>
                {activePatient.date_of_birth ? (
                  <span className="ml-2 text-[#64748B]">
                    {tCommon("dob")} {activePatient.date_of_birth}
                  </span>
                ) : null}
                {activePatient.phone ? (
                  <span className="ml-2 text-[#64748B]">
                    · {activePatient.phone}
                  </span>
                ) : null}
              </div>

              {canClinicalRead ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
                    <AlertCircle className="size-3.5 text-[#087E8B]" />
                    <span>{t("medicalAlertsLabel")}:</span>
                  </span>
                  {medicalHistory.length === 0 ? (
                    <Badge variant="outline" className="text-[11px] text-[#64748B]">
                      {t("noMedicalAlerts")}
                    </Badge>
                  ) : (
                    medicalHistory.slice(0, 3).map((item) => (
                      <Badge
                        key={item.id}
                        variant="secondary"
                        className="text-[11px]"
                      >
                        {item.title}
                      </Badge>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-[#087E8B]/30 bg-[#DFF5F5] px-4 py-2.5 text-xs font-medium text-[#16324F]"
        >
          <div className="flex items-center gap-2">
            <SuccessCheckmark />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-[#087E8B] hover:underline"
          >
            ×
          </button>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-[#16324F]/25 bg-white px-4 py-2.5 text-xs font-medium text-[#16324F]"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="text-[#087E8B] hover:underline"
          >
            ×
          </button>
        </div>
      ) : null}

      {chartLoading ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
          <Stethoscope className="size-4 animate-pulse text-[#087E8B]" />
          <span>{t("loadingChart")}</span>
        </div>
      ) : numericPatientId ? (
        <>
          {/* 2. Odontogram + Selected Tooth Details */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <OdontogramChart
                selectedTeeth={selectedTeeth}
                multiSelectMode={multiSelectMode}
                onToggleMultiSelect={() => setMultiSelectMode((prev) => !prev)}
                onToothClick={handleToothClick}
                onClearSelection={() => {
                  setSelectedTeeth([])
                  setFocusedTooth(null)
                }}
                toothRecords={patientToothRecords}
                treatments={patientTreatments}
              />
            </div>

            <div className="xl:col-span-4">
              <ToothDetailsPanel
                focusedTooth={focusedTooth}
                selectedTeeth={selectedTeeth}
                onSelectFocusedTooth={(num) => setFocusedTooth(num)}
                toothRecords={patientToothRecords}
                treatments={patientTreatments}
                visits={patientVisits}
                services={services}
                canClinicalWrite={canClinicalWrite}
                isSavingCondition={saveConditionMutation.isPending}
                onSaveCondition={async (input) => {
                  await saveConditionMutation.mutateAsync(input)
                }}
                onDeleteToothRecord={async (recordId) => {
                  await deleteToothRecordMutation.mutateAsync(recordId)
                }}
              />
            </div>
          </div>

          {/* 3. Treatment Summary, Assignment Form & Treatment Plan Queue */}
          <TreatmentAssignmentPanel
            patientId={numericPatientId}
            selectedTeeth={selectedTeeth}
            focusedTooth={focusedTooth}
            services={services}
            treatments={patientTreatments}
            followUps={patientFollowUps}
            visits={patientVisits}
            staffList={staffList}
            currentUserId={session?.userId ?? ""}
            currentUserName={session?.fullName ?? ""}
            canManageStaff={canManageStaff}
            canWriteTreatments={canWriteTreatments}
            canWriteBilling={canWriteBilling}
            isBusy={isBusy}
            isCreatingInvoice={createInvoiceFromPlanMutation.isPending}
            isSchedulingFollowUp={createFollowUpMutation.isPending}
            lastCreatedInvoiceNumber={lastCreatedInvoiceNumber}
            editingTreatment={editingTreatment}
            onSetEditingTreatment={setEditingTreatment}
            onCreateTreatments={async (input) => {
              await createTreatmentsMutation.mutateAsync(input)
            }}
            onUpdateTreatment={async (treatmentId, updates) => {
              await updateTreatmentMutation.mutateAsync({
                treatmentId,
                updates,
              })
            }}
            onChangeTreatmentStatus={async (treatmentId, status) => {
              await updateTreatmentMutation.mutateAsync({
                treatmentId,
                updates: { status },
              })
            }}
            onDeleteTreatment={async (treatmentId) => {
              await deleteTreatmentMutation.mutateAsync(treatmentId)
            }}
            onCreateInvoiceFromTreatments={async (itemsToBill) => {
              await createInvoiceFromPlanMutation.mutateAsync(itemsToBill)
            }}
            onCreateFollowUp={async (input) => {
              await createFollowUpMutation.mutateAsync(input)
            }}
          />
        </>
      ) : null}
    </div>
  )
}
