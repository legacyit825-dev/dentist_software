"use client"

import { useState, type FormEvent } from "react"
import { Plus, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"

import {
  encodeInvoiceCurrencyNote,
  formatMoney,
  getCurrencyOption,
  parseInvoiceCurrencyNote,
  PAYMENT_CURRENCIES,
  type PaymentCurrencyCode,
} from "@/components/billing/billingHelpers"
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
import type {
  DjangoCreateInvoiceInput,
  DjangoInvoiceDto,
  DjangoPatientDto,
  DjangoServiceDto,
  DjangoTreatmentDto,
  DjangoUpdateInvoiceInput,
  DjangoVisitDto,
} from "@/services/clinicApiService"

interface DraftLineItem {
  key: string
  serviceId: string
  treatmentId: string
  description: string
  quantity: string
  unitPrice: string
}

interface InvoiceFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingInvoice: DjangoInvoiceDto | null
  patients: DjangoPatientDto[]
  services: DjangoServiceDto[]
  visits: DjangoVisitDto[]
  treatments: DjangoTreatmentDto[]
  canClinicalRead: boolean
  canTreatmentPlansRead: boolean
  isSubmitting: boolean
  externalError: string
  onCreate: (
    payload: DjangoCreateInvoiceInput,
    issueImmediately: boolean
  ) => Promise<void>
  onUpdate: (
    invoiceId: number,
    payload: DjangoUpdateInvoiceInput
  ) => Promise<void>
}

function buildInitialItems(
  invoice: DjangoInvoiceDto | null,
  ratePerUsd = 1
): DraftLineItem[] {
  if (!invoice || invoice.items.length === 0) {
    return [
      {
        key: "item-0",
        serviceId: "",
        treatmentId: "",
        description: "",
        quantity: "1",
        unitPrice: "0.00",
      },
    ]
  }
  return invoice.items.map((item, idx) => ({
    key: `item-${item.id ?? idx}-${idx}`,
    serviceId: item.service ? String(item.service) : "",
    treatmentId: item.treatment ? String(item.treatment) : "",
    description: item.description ?? "",
    quantity: String(item.quantity ?? 1),
    unitPrice: (Number(item.unit_price ?? 0) * ratePerUsd).toFixed(2),
  }))
}

function InvoiceFormInner({
  editingInvoice,
  patients,
  services,
  visits,
  treatments,
  canClinicalRead,
  canTreatmentPlansRead,
  isSubmitting,
  externalError,
  onClose,
  onCreate,
  onUpdate,
}: Omit<InvoiceFormDialogProps, "open" | "onOpenChange"> & {
  onClose: () => void
}) {
  const t = useTranslations("DashboardPages.billing")
  const tForm = useTranslations("DashboardPages.billing.invoiceForm")
  const tCommon = useTranslations("DashboardPages.common")

  const isEditing = Boolean(editingInvoice)
  const todayIso = new Date().toISOString().slice(0, 10)
  const parsedCurrency = parseInvoiceCurrencyNote(editingInvoice?.notes)
  const initialCurrency: PaymentCurrencyCode = parsedCurrency?.currency ?? "USD"
  const initialRate = parsedCurrency?.ratePerUsd ?? 1

  const [currency, setCurrency] = useState<PaymentCurrencyCode>(initialCurrency)
  const [exchangeRate, setExchangeRate] = useState(String(initialRate))
  const [patientId, setPatientId] = useState(
    editingInvoice
      ? String(editingInvoice.patient)
      : patients[0]
        ? String(patients[0].id)
        : ""
  )
  const [visitId, setVisitId] = useState(
    editingInvoice?.visit ? String(editingInvoice.visit) : ""
  )
  const [issuedOn, setIssuedOn] = useState(
    editingInvoice?.issued_on ?? todayIso
  )
  const [dueOn, setDueOn] = useState(editingInvoice?.due_on ?? "")
  const [discount, setDiscount] = useState(() =>
    (Number(editingInvoice?.discount ?? 0) * initialRate).toFixed(2)
  )
  const [tax, setTax] = useState(() =>
    (Number(editingInvoice?.tax ?? 0) * initialRate).toFixed(2)
  )
  const [notes, setNotes] = useState(
    parsedCurrency ? parsedCurrency.cleanNotes : (editingInvoice?.notes ?? "")
  )
  const [issueImmediately, setIssueImmediately] = useState(true)
  const [items, setItems] = useState<DraftLineItem[]>(() =>
    buildInitialItems(editingInvoice, initialRate)
  )
  const [nextItemSeq, setNextItemSeq] = useState(items.length + 1)
  const [validationError, setValidationError] = useState("")

  const numericRate = currency === "USD" ? 1 : Number(exchangeRate)
  const activeRate = !Number.isNaN(numericRate) && numericRate > 0 ? numericRate : 1

  const serviceMap = new Map(services.map((s) => [s.id, s]))
  const treatmentMap = new Map(treatments.map((tr) => [tr.id, tr]))

  const numericPatientId = Number(patientId)
  const patientVisits = visits.filter((v) => v.patient === numericPatientId)
  const patientTreatments = treatments.filter(
    (tr) => tr.patient === numericPatientId && tr.status !== "cancelled"
  )

  const activeServices = services.filter((s) => s.is_active)

  function handlePatientChange(nextPatientId: string) {
    setPatientId(nextPatientId)
    setVisitId("")
    setItems((prev) =>
      prev.map((row) => ({
        ...row,
        treatmentId: "",
      }))
    )
    if (validationError) setValidationError("")
  }

  function handleAddLineItem() {
    setItems((prev) => [
      ...prev,
      {
        key: `item-new-${nextItemSeq}`,
        serviceId: "",
        treatmentId: "",
        description: "",
        quantity: "1",
        unitPrice: "0.00",
      },
    ])
    setNextItemSeq((c) => c + 1)
  }

  function handleRemoveLineItem(key: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== key) : prev))
  }

  function updateLineItem(key: string, patch: Partial<DraftLineItem>) {
    setItems((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row))
    )
    if (validationError) setValidationError("")
  }

  function handleCurrencyChange(nextCode: PaymentCurrencyCode) {
    const prevRateNum = Number(exchangeRate)
    const safePrevRate =
      currency === "USD" || Number.isNaN(prevRateNum) || prevRateNum <= 0
        ? 1
        : prevRateNum
    const nextOption = getCurrencyOption(nextCode)
    const factor = nextOption.defaultRatePerUsd / safePrevRate

    setCurrency(nextCode)
    setExchangeRate(String(nextOption.defaultRatePerUsd))
    setItems((prev) =>
      prev.map((row) => {
        const unit = Number(row.unitPrice)
        return Number.isNaN(unit)
          ? row
          : { ...row, unitPrice: (unit * factor).toFixed(2) }
      })
    )
    const discountVal = Number(discount)
    if (!Number.isNaN(discountVal)) {
      setDiscount((discountVal * factor).toFixed(2))
    }
    const taxVal = Number(tax)
    if (!Number.isNaN(taxVal)) {
      setTax((taxVal * factor).toFixed(2))
    }
    if (validationError) setValidationError("")
  }

  function handleServicePick(key: string, nextServiceId: string) {
    const svc = nextServiceId ? serviceMap.get(Number(nextServiceId)) : undefined
    if (!svc) {
      updateLineItem(key, { serviceId: "" })
      return
    }
    const converted = (Number(svc.price || 0) * activeRate).toFixed(2)
    updateLineItem(key, {
      serviceId: nextServiceId,
      treatmentId: "",
      description: svc.name,
      unitPrice: converted,
    })
  }

  function handleTreatmentPick(key: string, nextTreatmentId: string) {
    const tx = nextTreatmentId
      ? treatmentMap.get(Number(nextTreatmentId))
      : undefined
    if (!tx) {
      updateLineItem(key, { treatmentId: "" })
      return
    }
    const linkedSvc = serviceMap.get(tx.service)
    const basePrice = Number(tx.cost || linkedSvc?.price || 0)
    updateLineItem(key, {
      treatmentId: nextTreatmentId,
      serviceId: String(tx.service),
      description: linkedSvc?.name ?? `${tCommon("service")} #${tx.service}`,
      unitPrice: (basePrice * activeRate).toFixed(2),
    })
  }

  const subtotalNum = items.reduce((sum, row) => {
    const qty = Math.max(0, Number(row.quantity) || 0)
    const unit = Math.max(0, Number(row.unitPrice) || 0)
    return sum + qty * unit
  }, 0)
  const discountNum = Math.max(0, Number(discount) || 0)
  const taxNum = Math.max(0, Number(tax) || 0)
  const totalNum = Math.max(0, subtotalNum - discountNum + taxNum)
  const usdTotalNum = totalNum / activeRate

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    if (!patientId) {
      setValidationError(tForm("errPatientRequired"))
      return
    }

    if (currency !== "USD" && (Number.isNaN(numericRate) || numericRate <= 0)) {
      setValidationError(t("errValidRate"))
      return
    }

    const preparedItems = items
      .filter(
        (row) =>
          row.description.trim() || row.serviceId || row.treatmentId
      )
      .map((row) => {
        const qty = Number(row.quantity)
        const unit = Number(row.unitPrice)
        return {
          row,
          qty,
          unit,
        }
      })

    if (preparedItems.length === 0) {
      setValidationError(tForm("errAtLeastOneItem"))
      return
    }

    for (const entry of preparedItems) {
      if (
        Number.isNaN(entry.qty) ||
        entry.qty < 1 ||
        Number.isNaN(entry.unit) ||
        entry.unit < 0 ||
        !entry.row.description.trim()
      ) {
        setValidationError(tForm("errInvalidPrice"))
        return
      }
    }

    setValidationError("")

    const payload: DjangoCreateInvoiceInput = {
      patient: Number(patientId),
      visit: visitId ? Number(visitId) : null,
      issued_on: issuedOn || todayIso,
      due_on: dueOn || null,
      discount: (discountNum / activeRate).toFixed(2),
      tax: (taxNum / activeRate).toFixed(2),
      notes: encodeInvoiceCurrencyNote(notes, currency, activeRate),
      items: preparedItems.map(({ row, qty, unit }) => ({
        service: row.serviceId ? Number(row.serviceId) : null,
        treatment: row.treatmentId ? Number(row.treatmentId) : null,
        description: row.description.trim(),
        quantity: Math.round(qty),
        unit_price: (unit / activeRate).toFixed(2),
      })),
    }

    if (editingInvoice) {
      await onUpdate(editingInvoice.id, payload)
    } else {
      await onCreate(payload, issueImmediately)
    }
  }

  const displayedError = validationError || externalError

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-5" noValidate>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="inv-patient" className="text-[#16324F]">
            {tForm("patientRequired")}
          </Label>
          <select
            id="inv-patient"
            value={patientId}
            disabled={isEditing}
            onChange={(e) => handlePatientChange(e.target.value)}
            required
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B] disabled:bg-[#F8FAFC]"
          >
            <option value="">{tForm("selectPatient")}</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.first_name} {p.last_name} ({p.patient_code})
              </option>
            ))}
          </select>
        </div>

        {canClinicalRead ? (
          <div className="space-y-1.5">
            <Label htmlFor="inv-visit" className="text-[#16324F]">
              {tForm("visitOptional")}
            </Label>
            <select
              id="inv-visit"
              value={visitId}
              onChange={(e) => setVisitId(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B]"
            >
              <option value="">{tForm("noVisit")}</option>
              {patientVisits.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.visit_date} · {v.chief_complaint || v.diagnosis || `#${v.id}`}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="inv-issued-on" className="text-[#16324F]">
            {tForm("issuedOn")}
          </Label>
          <Input
            id="inv-issued-on"
            type="date"
            value={issuedOn}
            onChange={(e) => setIssuedOn(e.target.value)}
            className="h-9 border-[#E2E8F0] bg-white"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="inv-due-on" className="text-[#16324F]">
            {tForm("dueOn")}
          </Label>
          <Input
            id="inv-due-on"
            type="date"
            value={dueOn}
            onChange={(e) => setDueOn(e.target.value)}
            className="h-9 border-[#E2E8F0] bg-white"
          />
        </div>
      </div>

      {/* Invoice Currency & Exchange Rate */}
      <div
        className={
          currency === "USD"
            ? "grid grid-cols-1 gap-3"
            : "grid grid-cols-1 gap-3 sm:grid-cols-2"
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="inv-currency" className="text-[#16324F]">
            {t("currencyLabel")}
          </Label>
          <select
            id="inv-currency"
            value={currency}
            onChange={(e) =>
              handleCurrencyChange(e.target.value as PaymentCurrencyCode)
            }
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B]"
          >
            {PAYMENT_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {t(`currencies.${c.code}`)}
              </option>
            ))}
          </select>
        </div>

        {currency !== "USD" ? (
          <div className="space-y-1.5">
            <Label htmlFor="inv-rate" className="text-[#16324F]">
              {t("exchangeRateLabel", { currency })}
            </Label>
            <Input
              id="inv-rate"
              type="number"
              step="0.0001"
              min="0.0001"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              className="h-9 border-[#E2E8F0] bg-white"
              required
            />
          </div>
        ) : null}
      </div>

      {/* Line Items */}
      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-wider text-[#16324F] uppercase">
            {tForm("lineItemsTitle")}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddLineItem}
            className="h-8 border-[#087E8B]/40 bg-white px-2.5 text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
          >
            <Plus className="size-3.5" />
            <span>{tForm("addItemBtn")}</span>
          </Button>
        </div>

        <div className="space-y-3">
          {items.map((row) => {
            const rowTotal =
              (Math.max(0, Number(row.quantity) || 0) *
                Math.max(0, Number(row.unitPrice) || 0))
            return (
              <div
                key={row.key}
                className="space-y-2.5 rounded-lg border border-[#E2E8F0] bg-white p-3"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-[#64748B]">
                      {tForm("serviceOptional")}
                    </Label>
                    <select
                      value={row.serviceId}
                      onChange={(e) => handleServicePick(row.key, e.target.value)}
                      className="h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-xs text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                    >
                      <option value="">{tForm("customItem")}</option>
                      {activeServices.map((svc) => (
                        <option key={svc.id} value={svc.id}>
                          {svc.name} (
                          {formatMoney(
                            Number(svc.price || 0) * activeRate,
                            currency
                          )}
                          )
                        </option>
                      ))}
                    </select>
                  </div>

                  {canTreatmentPlansRead ? (
                    <div className="space-y-1">
                      <Label className="text-xs text-[#64748B]">
                        {tForm("treatmentOptional")}
                      </Label>
                      <select
                        value={row.treatmentId}
                        onChange={(e) =>
                          handleTreatmentPick(row.key, e.target.value)
                        }
                        className="h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-xs text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                      >
                        <option value="">{tForm("noTreatment")}</option>
                        {patientTreatments.map((tx) => {
                          const svcName =
                            serviceMap.get(tx.service)?.name ??
                            `${tCommon("service")} #${tx.service}`
                          return (
                            <option key={tx.id} value={tx.id}>
                              {svcName}
                              {tx.tooth_number ? ` (#${tx.tooth_number})` : ""} ·{" "}
                              {formatMoney(
                                Number(tx.cost || 0) * activeRate,
                                currency
                              )}
                            </option>
                          )
                        })}
                      </select>
                    </div>
                  ) : null}
                </div>

                <div className="grid grid-cols-12 items-end gap-2">
                  <div className="col-span-12 space-y-1 sm:col-span-5">
                    <Label className="text-xs text-[#16324F]">
                      {tForm("descriptionLabel")}
                    </Label>
                    <Input
                      value={row.description}
                      onChange={(e) =>
                        updateLineItem(row.key, { description: e.target.value })
                      }
                      placeholder={tForm("descriptionPlaceholder")}
                      className="h-8 border-[#E2E8F0] text-xs"
                    />
                  </div>
                  <div className="col-span-4 space-y-1 sm:col-span-2">
                    <Label className="text-xs text-[#16324F]">
                      {tForm("qtyLabel")}
                    </Label>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={row.quantity}
                      onChange={(e) =>
                        updateLineItem(row.key, { quantity: e.target.value })
                      }
                      className="h-8 border-[#E2E8F0] text-xs"
                    />
                  </div>
                  <div className="col-span-5 space-y-1 sm:col-span-3">
                    <Label className="text-xs text-[#16324F]">
                      {tForm("unitPriceCurrencyLabel", { currency })}
                    </Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.unitPrice}
                      onChange={(e) =>
                        updateLineItem(row.key, { unitPrice: e.target.value })
                      }
                      className="h-8 border-[#E2E8F0] text-xs"
                    />
                  </div>
                  <div className="col-span-3 flex items-center justify-end gap-1 sm:col-span-2">
                    <span className="text-xs font-semibold text-[#16324F]">
                      {formatMoney(rowTotal, currency)}
                    </span>
                    {items.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveLineItem(row.key)}
                        aria-label={tForm("removeItemBtn")}
                        className="inline-flex size-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#DFF5F5] hover:text-[#16324F]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Discount, Tax & Notes */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="inv-discount" className="text-[#16324F]">
            {tForm("discountCurrencyInput", { currency })}
          </Label>
          <Input
            id="inv-discount"
            type="number"
            min="0"
            step="0.01"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            className="h-9 border-[#E2E8F0] bg-white"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="inv-tax" className="text-[#16324F]">
            {tForm("taxCurrencyInput", { currency })}
          </Label>
          <Input
            id="inv-tax"
            type="number"
            min="0"
            step="0.01"
            value={tax}
            onChange={(e) => setTax(e.target.value)}
            className="h-9 border-[#E2E8F0] bg-white"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="inv-notes" className="text-[#16324F]">
          {tForm("notesInput")}
        </Label>
        <Textarea
          id="inv-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={tForm("notesPlaceholder")}
          className="border-[#E2E8F0] bg-white"
        />
      </div>

      {/* Live Summary */}
      <div className="space-y-1 rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/55 px-4 py-3 text-xs">
        <div className="flex items-center justify-between text-[#64748B]">
          <span>{t("subtotalLabel")}</span>
          <span>{formatMoney(subtotalNum, currency)}</span>
        </div>
        <div className="flex items-center justify-between text-[#64748B]">
          <span>{t("discountLabel")}</span>
          <span>-{formatMoney(discountNum, currency)}</span>
        </div>
        <div className="flex items-center justify-between text-[#64748B]">
          <span>{t("taxLabel")}</span>
          <span>+{formatMoney(taxNum, currency)}</span>
        </div>
        <div className="flex items-center justify-between border-t border-[#087E8B]/20 pt-1.5 text-sm font-semibold text-[#16324F]">
          <span>{t("totalLabel")}</span>
          <span className="text-[#087E8B]">{formatMoney(totalNum, currency)}</span>
        </div>
        {currency !== "USD" ? (
          <div className="flex items-center justify-between text-[11px] text-[#64748B]">
            <span>{t("usdEquivalentLabel")}</span>
            <span>{formatMoney(usdTotalNum)} USD</span>
          </div>
        ) : null}
      </div>

      {!isEditing ? (
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#16324F]">
          <input
            type="checkbox"
            checked={issueImmediately}
            onChange={(e) => setIssueImmediately(e.target.checked)}
            className="size-4 accent-[#087E8B]"
          />
          <span>{tForm("issueImmediately")}</span>
        </label>
      ) : null}

      {displayedError ? (
        <p
          role="alert"
          className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
        >
          {displayedError}
        </p>
      ) : null}

      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="border-[#E2E8F0] text-[#16324F]"
        >
          {tCommon("cancel")}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
        >
          {isSubmitting
            ? tCommon("saving")
            : isEditing
              ? tForm("updateSubmit")
              : tForm("createSubmit")}
        </Button>
      </div>
    </form>
  )
}

export function InvoiceFormDialog(props: InvoiceFormDialogProps) {
  const tForm = useTranslations("DashboardPages.billing.invoiceForm")
  const { open, onOpenChange, editingInvoice } = props
  const dialogKey = editingInvoice
    ? `edit-${editingInvoice.id}-${editingInvoice.updated_at}`
    : `create-${open ? "open" : "closed"}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border border-[#E2E8F0] bg-white p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-[#16324F]">
            {editingInvoice
              ? tForm("editTitle", { number: editingInvoice.invoice_number })
              : tForm("createTitle")}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#64748B]">
            {editingInvoice ? tForm("editDesc") : tForm("createDesc")}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <InvoiceFormInner
            key={dialogKey}
            {...props}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
