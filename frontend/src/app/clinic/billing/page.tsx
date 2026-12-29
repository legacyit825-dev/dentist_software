"use client"

import { useState, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Ban,
  CheckCircle2,
  CreditCard,
  Eye,
  FilePlus2,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Send,
  Wallet,
  XCircle,
} from "lucide-react"
import { useTranslations } from "next-intl"

import { Counter } from "@/components/animations/Counter"
import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import {
  canCancelInvoice,
  canEditInvoice,
  encodePaymentCurrencyNote,
  formatInvoiceMoney,
  formatMoney,
  getCurrencyOption,
  getInvoiceBadgeVariant,
  INVOICE_STATUS_OPTIONS,
  isInvoiceClosed,
  parseInvoiceCurrencyNote,
  parsePaymentCurrencyNote,
  PAYMENT_CURRENCIES,
  PAYMENT_METHOD_OPTIONS,
  type PaymentCurrencyCode,
} from "@/components/billing/billingHelpers"
import { InvoiceDetailDialog } from "@/components/billing/InvoiceDetailDialog"
import { InvoiceFormDialog } from "@/components/billing/InvoiceFormDialog"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { hasPermission } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import {
  clinicApiService,
  type DjangoCreateInvoiceInput,
  type DjangoInvoiceDto,
  type DjangoPaymentMethod,
  type DjangoUpdateInvoiceInput,
} from "@/services/clinicApiService"

export default function ClinicBillingPage() {
  const t = useTranslations("DashboardPages.billing")
  const tCommon = useTranslations("DashboardPages.common")
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const clinicName = activeClinic?.name ?? tCommon("clinicFallback")
  const role = session?.activeRole

  const canWriteBilling = hasPermission(role, "billing:write", activeClinic)
  const canClinicalRead = hasPermission(role, "clinical:read", activeClinic)
  const canTreatmentPlansRead = hasPermission(
    role,
    "treatment_plans:read",
    activeClinic
  )

  // Filters
  const [invoiceSearch, setInvoiceSearch] = useState("")
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState("")
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("")
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("")

  // Modals & action feedback
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<DjangoInvoiceDto | null>(
    null
  )
  const [detailInvoiceId, setDetailInvoiceId] = useState<number | null>(null)
  const [paymentModalInvoice, setPaymentModalInvoice] =
    useState<DjangoInvoiceDto | null>(null)

  const [confirmRowAction, setConfirmRowAction] = useState<
    | { kind: "cancel-invoice"; id: number }
    | { kind: "void-payment"; id: number }
    | { kind: "refund-payment"; id: number }
    | null
  >(null)

  // Payment form state
  const [currency, setCurrency] = useState<PaymentCurrencyCode>("USD")
  const [exchangeRate, setExchangeRate] = useState("1")
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState<DjangoPaymentMethod>("card")
  const [reference, setReference] = useState("")
  const [notes, setNotes] = useState("")
  const [paymentFormError, setPaymentFormError] = useState("")
  const [invoiceFormError, setInvoiceFormError] = useState("")
  const [bannerSuccess, setBannerSuccess] = useState("")
  const [bannerError, setBannerError] = useState("")

  // Unfiltered clinic totals & lookup maps
  const { data: allInvoices = [] } = useQuery({
    queryKey: ["clinic", clinicId, "invoices", "all"],
    queryFn: () => clinicApiService.getInvoices(),
    enabled: Boolean(session && clinicId),
  })

  const { data: allPayments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "payments", "all"],
    queryFn: () => clinicApiService.getPayments(),
    enabled: Boolean(session && clinicId),
  })

  // Database-filtered lists
  const { data: filteredInvoices = [], isLoading: invoicesLoading } = useQuery({
    queryKey: [
      "clinic",
      clinicId,
      "invoices",
      "filtered",
      invoiceStatusFilter,
      invoiceSearch.trim(),
    ],
    queryFn: () =>
      clinicApiService.getInvoices({
        status: invoiceStatusFilter || undefined,
        search: invoiceSearch.trim() || undefined,
      }),
    enabled: Boolean(session && clinicId),
  })

  const { data: filteredPayments = [], isLoading: paymentsLoading } = useQuery({
    queryKey: [
      "clinic",
      clinicId,
      "payments",
      "filtered",
      paymentStatusFilter,
      paymentMethodFilter,
    ],
    queryFn: () =>
      clinicApiService.getPayments({
        status: paymentStatusFilter || undefined,
        method: paymentMethodFilter || undefined,
      }),
    enabled: Boolean(session && clinicId),
  })

  // Supporting clinic records for invoice authoring
  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const { data: services = [] } = useQuery({
    queryKey: ["clinic", clinicId, "services"],
    queryFn: () => clinicApiService.getServices(),
    enabled: Boolean(session && clinicId),
  })

  const { data: visits = [] } = useQuery({
    queryKey: ["clinic", clinicId, "visits"],
    queryFn: () => clinicApiService.getVisits(),
    enabled: Boolean(session && clinicId && canClinicalRead),
  })

  const { data: treatments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "treatments"],
    queryFn: () => clinicApiService.getTreatments(),
    enabled: Boolean(session && clinicId && canTreatmentPlansRead),
  })

  async function invalidateBillingQueries() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["clinic", clinicId, "invoices"] }),
      queryClient.invalidateQueries({ queryKey: ["clinic", clinicId, "payments"] }),
      queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "dashboard-summary"],
      }),
    ])
  }

  // Mutations
  const createInvoiceMutation = useMutation({
    mutationFn: async ({
      payload,
      issueImmediately,
    }: {
      payload: DjangoCreateInvoiceInput
      issueImmediately: boolean
    }) => {
      const created = await clinicApiService.createInvoice(payload)
      if (issueImmediately) {
        return clinicApiService.issueInvoice(created.id)
      }
      return created
    },
    onSuccess: async (created) => {
      setInvoiceFormError("")
      setBannerError("")
      setBannerSuccess(
        t("notices.invoiceCreated", {
          number: created.invoice_number,
          total: formatInvoiceMoney(
            created.total,
            parseInvoiceCurrencyNote(created.notes)
          ),
        })
      )
      setInvoiceDialogOpen(false)
      setEditingInvoice(null)
      await invalidateBillingQueries()
    },
    onError: (err) => {
      setInvoiceFormError(
        err instanceof Error ? err.message : t("errors.failedCreateInvoice")
      )
    },
  })

  const updateInvoiceMutation = useMutation({
    mutationFn: ({
      invoiceId,
      payload,
    }: {
      invoiceId: number
      payload: DjangoUpdateInvoiceInput
    }) => clinicApiService.updateInvoice(invoiceId, payload),
    onSuccess: async (updated) => {
      setInvoiceFormError("")
      setBannerError("")
      setBannerSuccess(
        t("notices.invoiceUpdated", { number: updated.invoice_number })
      )
      setInvoiceDialogOpen(false)
      setEditingInvoice(null)
      await invalidateBillingQueries()
    },
    onError: (err) => {
      setInvoiceFormError(
        err instanceof Error ? err.message : t("errors.failedUpdateInvoice")
      )
    },
  })

  const issueInvoiceMutation = useMutation({
    mutationFn: clinicApiService.issueInvoice,
    onSuccess: async (updated) => {
      setBannerError("")
      setBannerSuccess(
        t("notices.invoiceIssued", { number: updated.invoice_number })
      )
      await invalidateBillingQueries()
    },
    onError: (err) => {
      setBannerError(
        err instanceof Error ? err.message : t("errors.failedIssueInvoice")
      )
    },
  })

  const cancelInvoiceMutation = useMutation({
    mutationFn: clinicApiService.cancelInvoice,
    onSuccess: async (updated) => {
      setBannerError("")
      setConfirmRowAction(null)
      setBannerSuccess(
        t("notices.invoiceCancelled", { number: updated.invoice_number })
      )
      await invalidateBillingQueries()
    },
    onError: (err) => {
      setBannerError(
        err instanceof Error ? err.message : t("errors.failedCancelInvoice")
      )
    },
  })

  const paymentMutation = useMutation({
    mutationFn: clinicApiService.createPayment,
    onSuccess: async (created) => {
      setBannerError("")
      setBannerSuccess(
        t("receiptSaved", {
          receipt: created.receipt_number,
          amount: formatMoney(created.amount),
        })
      )
      setPaymentModalInvoice(null)
      setAmount("")
      setReference("")
      setNotes("")
      setPaymentFormError("")
      await invalidateBillingQueries()
    },
    onError: (err) => {
      setPaymentFormError(
        err instanceof Error ? err.message : t("errors.failedPayment")
      )
    },
  })

  const voidPaymentMutation = useMutation({
    mutationFn: clinicApiService.voidPayment,
    onSuccess: async (updated) => {
      setBannerError("")
      setConfirmRowAction(null)
      setBannerSuccess(
        t("notices.paymentVoided", { receipt: updated.receipt_number })
      )
      await invalidateBillingQueries()
    },
    onError: (err) => {
      setBannerError(
        err instanceof Error ? err.message : t("errors.failedVoidPayment")
      )
    },
  })

  const refundPaymentMutation = useMutation({
    mutationFn: clinicApiService.refundPayment,
    onSuccess: async (updated) => {
      setBannerError("")
      setConfirmRowAction(null)
      setBannerSuccess(
        t("notices.paymentRefunded", { receipt: updated.receipt_number })
      )
      await invalidateBillingQueries()
    },
    onError: (err) => {
      setBannerError(
        err instanceof Error ? err.message : t("errors.failedRefundPayment")
      )
    },
  })

  const anyActionBusy =
    createInvoiceMutation.isPending ||
    updateInvoiceMutation.isPending ||
    issueInvoiceMutation.isPending ||
    cancelInvoiceMutation.isPending ||
    paymentMutation.isPending ||
    voidPaymentMutation.isPending ||
    refundPaymentMutation.isPending

  // Lookup maps
  const patientMap = new Map(
    patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])
  )
  const invoiceMap = new Map(allInvoices.map((inv) => [inv.id, inv]))

  const detailInvoice =
    detailInvoiceId !== null
      ? (allInvoices.find((inv) => inv.id === detailInvoiceId) ??
        filteredInvoices.find((inv) => inv.id === detailInvoiceId) ??
        null)
      : null

  // Clinic-wide KPIs excluding cancelled/refunded invoices from active receivable totals
  const activeInvoices = allInvoices.filter(
    (inv) => !isInvoiceClosed(inv.status)
  )
  const totalBilled = activeInvoices.reduce(
    (acc, inv) => acc + Number(inv.total || 0),
    0
  )
  const totalPaid = activeInvoices.reduce(
    (acc, inv) => acc + Number(inv.paid_amount || 0),
    0
  )
  const totalBalance = activeInvoices.reduce(
    (acc, inv) => acc + Number(inv.balance || 0),
    0
  )

  function openCreateInvoiceModal() {
    setEditingInvoice(null)
    setInvoiceFormError("")
    setInvoiceDialogOpen(true)
  }

  function openEditInvoiceModal(invoice: DjangoInvoiceDto) {
    setEditingInvoice(invoice)
    setInvoiceFormError("")
    setInvoiceDialogOpen(true)
  }

  function openPaymentModal(invoice: DjangoInvoiceDto) {
    const invCurrency = parseInvoiceCurrencyNote(invoice.notes)
    const initialCode = invCurrency?.currency ?? "USD"
    const initialRate = invCurrency?.ratePerUsd ?? 1
    const baseUsd = Number(invoice.balance || invoice.total || 0)

    setPaymentModalInvoice(invoice)
    setCurrency(initialCode)
    setExchangeRate(String(initialRate))
    setAmount(
      baseUsd > 0 ? (baseUsd * initialRate).toFixed(2) : ""
    )
    setMethod("card")
    setReference("")
    setNotes("")
    setPaymentFormError("")
  }

  function handleCurrencyChange(nextCode: PaymentCurrencyCode) {
    const prevRate = Number(exchangeRate)
    const currentAmountNum = Number(amount)
    const usdBase =
      !Number.isNaN(currentAmountNum) &&
      currentAmountNum > 0 &&
      !Number.isNaN(prevRate) &&
      prevRate > 0
        ? currentAmountNum / prevRate
        : Number(paymentModalInvoice?.balance || paymentModalInvoice?.total || 0)

    const nextOption = getCurrencyOption(nextCode)
    setCurrency(nextCode)
    setExchangeRate(String(nextOption.defaultRatePerUsd))
    if (!Number.isNaN(usdBase) && usdBase > 0) {
      setAmount((usdBase * nextOption.defaultRatePerUsd).toFixed(2))
    }
    setPaymentFormError("")
  }

  async function handleRecordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!paymentModalInvoice || paymentMutation.isPending) return
    const numeric = Number(amount)
    if (!amount.trim() || Number.isNaN(numeric) || numeric <= 0) {
      setPaymentFormError(t("errValidAmount"))
      return
    }
    const rateNum = currency === "USD" ? 1 : Number(exchangeRate)
    if (Number.isNaN(rateNum) || rateNum <= 0) {
      setPaymentFormError(t("errValidRate"))
      return
    }
    const usdEquivalent = currency === "USD" ? numeric : numeric / rateNum
    if (Number.isNaN(usdEquivalent) || usdEquivalent <= 0) {
      setPaymentFormError(t("errValidAmount"))
      return
    }
    setPaymentFormError("")
    await paymentMutation.mutateAsync({
      invoice: paymentModalInvoice.id,
      amount: usdEquivalent.toFixed(2),
      method,
      reference: reference.trim() || undefined,
      notes: encodePaymentCurrencyNote(notes, currency, numeric, rateNum),
    })
  }

  return (
    <ProtectedRouteGuard requiredPermission="billing:read" requireClinicSelection>
      <DashboardShell
        title={t("title")}
        subtitle={t("subtitle", { name: clinicName })}
        actions={
          canWriteBilling ? (
            <Button
              type="button"
              onClick={openCreateInvoiceModal}
              className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
            >
              <FilePlus2 className="size-4" />
              <span>{t("newInvoiceBtn")}</span>
            </Button>
          ) : null
        }
      >
        <div className="space-y-6">
          {bannerSuccess ? (
            <div
              role="status"
              className="flex items-center justify-between gap-2.5 rounded-xl border border-[#087E8B]/30 bg-[#DFF5F5] px-4 py-3 text-xs font-medium text-[#16324F]"
            >
              <div className="flex items-center gap-2.5">
                <SuccessCheckmark />
                <span>{bannerSuccess}</span>
              </div>
              <button
                type="button"
                onClick={() => setBannerSuccess("")}
                className="text-[#087E8B] hover:underline"
              >
                ×
              </button>
            </div>
          ) : null}

          {bannerError ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-2.5 rounded-xl border border-[#16324F]/25 bg-white px-4 py-3 text-xs font-medium text-[#16324F]"
            >
              <span>{bannerError}</span>
              <button
                type="button"
                onClick={() => setBannerError("")}
                className="text-[#087E8B] hover:underline"
              >
                ×
              </button>
            </div>
          ) : null}

          {/* Summary KPI Cards */}
          <StaggerGroup
            immediate
            stagger={0.06}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <InteractiveCard tilt={false}>
              <Card className="h-full rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      {t("totalBilled")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      <Counter value={totalBilled} prefix="$" decimals={2} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {t("invoicesCount", { count: activeInvoices.length })}
                    </p>
                  </div>
                  <div
                    data-card-icon
                    className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]"
                  >
                    <Receipt className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </InteractiveCard>

            <InteractiveCard tilt={false}>
              <Card className="h-full rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      {t("collected")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#087E8B]">
                      <Counter value={totalPaid} prefix="$" decimals={2} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {t("receiptsCount", {
                        count: allPayments.filter((p) => p.status === "completed")
                          .length,
                      })}
                    </p>
                  </div>
                  <div
                    data-card-icon
                    className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]"
                  >
                    <CheckCircle2 className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </InteractiveCard>

            <InteractiveCard tilt={false}>
              <Card className="h-full rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
                <CardContent className="flex items-center justify-between px-6">
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      {t("outstanding")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      <Counter value={totalBalance} prefix="$" decimals={2} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {t("acrossInvoices")}
                    </p>
                  </div>
                  <div
                    data-card-icon
                    className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]"
                  >
                    <Wallet className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </InteractiveCard>
          </StaggerGroup>

          {/* Invoices Table */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="flex flex-col gap-3 px-6 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <Receipt className="size-4 text-[#087E8B]" />
                <span>{t("invoicesTitle", { count: filteredInvoices.length })}</span>
              </CardTitle>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-[#64748B]" />
                  <Input
                    value={invoiceSearch}
                    onChange={(e) => setInvoiceSearch(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="h-9 border-[#E2E8F0] bg-white pl-9 text-xs"
                  />
                </div>
                <select
                  aria-label={t("statusFilterAria")}
                  value={invoiceStatusFilter}
                  onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                  className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                >
                  <option value="">{t("allStatuses")}</option>
                  {INVOICE_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {t(`invoiceStatuses.${statusOption}`)}
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>

            <CardContent className="px-6">
              {invoicesLoading ? (
                <p className="text-sm text-[#64748B]">{t("loadingInvoices")}</p>
              ) : filteredInvoices.length === 0 ? (
                <p className="text-sm text-[#64748B]">{t("emptyInvoices")}</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {filteredInvoices.map((invoice) => {
                    const patientName =
                      patientMap.get(invoice.patient) ??
                      `${tCommon("patient")} #${invoice.patient}`
                    const balanceNum = Number(invoice.balance || 0)
                    const closed = isInvoiceClosed(invoice.status)
                    const statusLabel =
                      t(`invoiceStatuses.${invoice.status}` as never) ||
                      invoice.status
                    const isConfirmCancel =
                      confirmRowAction?.kind === "cancel-invoice" &&
                      confirmRowAction.id === invoice.id
                    const invoiceCurrency = parseInvoiceCurrencyNote(invoice.notes)

                    return (
                      <div
                        key={invoice.id}
                        className="flex flex-col justify-between gap-3 py-4 lg:flex-row lg:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailInvoiceId(invoice.id)}
                              className="font-mono text-sm font-semibold text-[#16324F] hover:text-[#087E8B] hover:underline"
                            >
                              {invoice.invoice_number}
                            </button>
                            <Badge variant={getInvoiceBadgeVariant(invoice.status)}>
                              {statusLabel}
                            </Badge>
                            {invoiceCurrency ? (
                              <Badge variant="muted">
                                {invoiceCurrency.currency}
                              </Badge>
                            ) : null}
                            <span className="text-xs text-[#64748B]">
                              {t("issuedLabel", { date: invoice.issued_on })}
                            </span>
                            {invoice.due_on ? (
                              <span className="text-xs text-[#64748B]">
                                · {t("dueLabel", { date: invoice.due_on })}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs font-medium text-[#16324F]">
                            {patientName}
                          </p>
                          {invoice.items.length > 0 ? (
                            <p className="text-xs text-[#64748B]">
                              {invoice.items
                                .map(
                                  (it) =>
                                    `${it.description} (${formatInvoiceMoney(
                                      it.line_total,
                                      invoiceCurrency
                                    )})`
                                )
                                .join(" · ")}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="mr-1 text-left text-xs lg:text-right">
                            <p className="font-semibold text-[#16324F]">
                              {t("totalLabel")}:{" "}
                              {formatInvoiceMoney(invoice.total, invoiceCurrency)}
                              {invoiceCurrency ? (
                                <span className="ml-1 font-normal text-[#64748B]">
                                  ({formatMoney(invoice.total)} USD)
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[#64748B]">
                              {t("paidLabel")}:{" "}
                              {formatInvoiceMoney(
                                invoice.paid_amount,
                                invoiceCurrency
                              )}{" "}
                              · {t("balanceLabel")}:{" "}
                              <span className="font-medium text-[#087E8B]">
                                {formatInvoiceMoney(
                                  invoice.balance,
                                  invoiceCurrency
                                )}
                              </span>
                            </p>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setDetailInvoiceId(invoice.id)}
                            className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                          >
                            <Eye className="size-3.5 text-[#087E8B]" />
                            <span>{t("viewBtn")}</span>
                          </Button>

                          {canWriteBilling && invoice.status === "draft" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={anyActionBusy}
                              onClick={() =>
                                void issueInvoiceMutation.mutateAsync(invoice.id)
                              }
                              className="h-8 border-[#087E8B]/40 px-2.5 text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                            >
                              <Send className="size-3.5" />
                              <span>{t("issueBtn")}</span>
                            </Button>
                          ) : null}

                          {canWriteBilling && canEditInvoice(invoice) ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={anyActionBusy}
                              onClick={() => openEditInvoiceModal(invoice)}
                              className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                            >
                              <Pencil className="size-3.5 text-[#087E8B]" />
                              <span>{t("editBtn")}</span>
                            </Button>
                          ) : null}

                          {canWriteBilling && canCancelInvoice(invoice) ? (
                            isConfirmCancel ? (
                              <Button
                                type="button"
                                size="sm"
                                disabled={anyActionBusy}
                                onClick={() =>
                                  void cancelInvoiceMutation.mutateAsync(invoice.id)
                                }
                                className="h-8 bg-[#16324F] px-2.5 text-xs text-white"
                              >
                                {t("confirmCancelInvoice")}
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={anyActionBusy}
                                onClick={() =>
                                  setConfirmRowAction({
                                    kind: "cancel-invoice",
                                    id: invoice.id,
                                  })
                                }
                                className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#64748B]"
                              >
                                <XCircle className="size-3.5" />
                                <span>{t("cancelInvoiceBtn")}</span>
                              </Button>
                            )
                          ) : null}

                          {canWriteBilling && !closed && balanceNum > 0 ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={anyActionBusy}
                              onClick={() => openPaymentModal(invoice)}
                              className="h-8 bg-[#087E8B] px-3 text-xs text-white hover:bg-[#087E8B]/90"
                            >
                              <Plus className="size-3.5" />
                              <span>{t("recordPaymentBtn")}</span>
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment History */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="flex flex-col gap-3 px-6 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <CreditCard className="size-4 text-[#087E8B]" />
                <span>{t("receiptsTitle", { count: filteredPayments.length })}</span>
              </CardTitle>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={t("methodFilterAria")}
                  value={paymentMethodFilter}
                  onChange={(e) => setPaymentMethodFilter(e.target.value)}
                  className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                >
                  <option value="">{t("allMethods")}</option>
                  {PAYMENT_METHOD_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {t(`paymentMethods.${m}`)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t("statusFilterAria")}
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                >
                  <option value="">{t("allStatuses")}</option>
                  <option value="completed">{t("paymentStatuses.completed")}</option>
                  <option value="void">{t("paymentStatuses.void")}</option>
                  <option value="refunded">{t("paymentStatuses.refunded")}</option>
                </select>
              </div>
            </CardHeader>

            <CardContent className="px-6">
              {paymentsLoading ? (
                <p className="text-sm text-[#64748B]">{t("loadingInvoices")}</p>
              ) : filteredPayments.length === 0 ? (
                <p className="text-sm text-[#64748B]">{t("emptyReceipts")}</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {filteredPayments.map((payment) => {
                    const linkedInvoice = invoiceMap.get(payment.invoice)
                    const patientLabel = linkedInvoice
                      ? (patientMap.get(linkedInvoice.patient) ?? "")
                      : ""
                    const methodLabel =
                      t(`paymentMethods.${payment.method}` as never) ||
                      payment.method
                    const statusLabel =
                      t(`paymentStatuses.${payment.status}` as never) ||
                      payment.status
                    const isCompleted = payment.status === "completed"
                    const isVoidConfirm =
                      confirmRowAction?.kind === "void-payment" &&
                      confirmRowAction.id === payment.id
                    const isRefundConfirm =
                      confirmRowAction?.kind === "refund-payment" &&
                      confirmRowAction.id === payment.id

                    return (
                      <div
                        key={payment.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-semibold text-[#16324F]">
                              {payment.receipt_number}
                            </span>
                            {linkedInvoice ? (
                              <button
                                type="button"
                                onClick={() => setDetailInvoiceId(linkedInvoice.id)}
                                className="font-mono text-[#087E8B] hover:underline"
                              >
                                {linkedInvoice.invoice_number}
                              </button>
                            ) : null}
                            {patientLabel ? (
                              <span className="text-[#16324F]">· {patientLabel}</span>
                            ) : null}
                          </div>
                          <p className="text-[#64748B]">
                            {t("methodLabelPrefix")} {methodLabel}
                            {payment.reference
                              ? ` · ${t("refPrefix")} ${payment.reference}`
                              : ""}{" "}
                            · {new Date(payment.paid_at).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary">{statusLabel}</Badge>
                          {(() => {
                            const currencyInfo = parsePaymentCurrencyNote(
                              payment.notes
                            )
                            return currencyInfo ? (
                              <span className="font-semibold text-[#087E8B]">
                                {formatMoney(
                                  currencyInfo.localAmount,
                                  currencyInfo.currency
                                )}{" "}
                                <span className="text-[11px] font-normal text-[#64748B]">
                                  ({formatMoney(payment.amount)} USD)
                                </span>
                              </span>
                            ) : (
                              <span className="font-semibold text-[#087E8B]">
                                {formatMoney(payment.amount)}
                              </span>
                            )
                          })()}

                          {canWriteBilling && isCompleted ? (
                            isVoidConfirm ? (
                              <Button
                                type="button"
                                size="sm"
                                disabled={anyActionBusy}
                                onClick={() =>
                                  void voidPaymentMutation.mutateAsync(payment.id)
                                }
                                className="h-7 bg-[#16324F] px-2 text-[11px] text-white"
                              >
                                {t("confirmVoid")}
                              </Button>
                            ) : isRefundConfirm ? (
                              <Button
                                type="button"
                                size="sm"
                                disabled={anyActionBusy}
                                onClick={() =>
                                  void refundPaymentMutation.mutateAsync(payment.id)
                                }
                                className="h-7 bg-[#16324F] px-2 text-[11px] text-white"
                              >
                                {t("confirmRefund")}
                              </Button>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={anyActionBusy}
                                  onClick={() =>
                                    setConfirmRowAction({
                                      kind: "void-payment",
                                      id: payment.id,
                                    })
                                  }
                                  className="h-7 border-[#E2E8F0] px-2 text-[11px] text-[#64748B]"
                                >
                                  <Ban className="size-3" />
                                  <span>{t("voidBtn")}</span>
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={anyActionBusy}
                                  onClick={() =>
                                    setConfirmRowAction({
                                      kind: "refund-payment",
                                      id: payment.id,
                                    })
                                  }
                                  className="h-7 border-[#E2E8F0] px-2 text-[11px] text-[#64748B]"
                                >
                                  <RotateCcw className="size-3" />
                                  <span>{t("refundBtn")}</span>
                                </Button>
                              </>
                            )
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Create / Edit Invoice Dialog */}
        <InvoiceFormDialog
          open={invoiceDialogOpen}
          onOpenChange={(open) => {
            setInvoiceDialogOpen(open)
            if (!open) {
              setEditingInvoice(null)
              setInvoiceFormError("")
            }
          }}
          editingInvoice={editingInvoice}
          patients={patients}
          services={services}
          visits={visits}
          treatments={treatments}
          canClinicalRead={canClinicalRead}
          canTreatmentPlansRead={canTreatmentPlansRead}
          isSubmitting={
            createInvoiceMutation.isPending || updateInvoiceMutation.isPending
          }
          externalError={invoiceFormError}
          onCreate={async (payload, issueImmediately) => {
            await createInvoiceMutation.mutateAsync({
              payload,
              issueImmediately,
            })
          }}
          onUpdate={async (invoiceId, payload) => {
            await updateInvoiceMutation.mutateAsync({ invoiceId, payload })
          }}
        />

        {/* Invoice Details Dialog */}
        <InvoiceDetailDialog
          invoice={detailInvoice}
          clinicName={clinicName}
          patientName={
            detailInvoice
              ? (patientMap.get(detailInvoice.patient) ??
                `${tCommon("patient")} #${detailInvoice.patient}`)
              : ""
          }
          payments={allPayments}
          canWriteBilling={canWriteBilling}
          isBusy={anyActionBusy}
          onClose={() => setDetailInvoiceId(null)}
          onRecordPayment={openPaymentModal}
          onEdit={openEditInvoiceModal}
          onIssue={async (invoiceId) => {
            await issueInvoiceMutation.mutateAsync(invoiceId)
          }}
          onCancelInvoice={async (invoiceId) => {
            await cancelInvoiceMutation.mutateAsync(invoiceId)
          }}
          onVoidPayment={async (paymentId) => {
            await voidPaymentMutation.mutateAsync(paymentId)
          }}
          onRefundPayment={async (paymentId) => {
            await refundPaymentMutation.mutateAsync(paymentId)
          }}
        />

        {/* Record Payment Dialog */}
        <Dialog
          open={Boolean(paymentModalInvoice)}
          onOpenChange={(open) => !open && setPaymentModalInvoice(null)}
        >
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                {t("dialogTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {paymentModalInvoice?.invoice_number} ·{" "}
                {paymentModalInvoice
                  ? formatInvoiceMoney(
                      paymentModalInvoice.balance,
                      parseInvoiceCurrencyNote(paymentModalInvoice.notes)
                    )
                  : ""}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="pay-currency" className="text-[#16324F]">
                  {t("currencyLabel")}
                </Label>
                <select
                  id="pay-currency"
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

              <div
                className={
                  currency === "USD"
                    ? "space-y-1.5"
                    : "grid grid-cols-1 gap-3 sm:grid-cols-2"
                }
              >
                <div className="space-y-1.5">
                  <Label htmlFor="pay-amount" className="text-[#16324F]">
                    {t("amountCurrencyLabel", { currency })}
                  </Label>
                  <Input
                    id="pay-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="h-9 border-[#E2E8F0] bg-white"
                    required
                  />
                </div>

                {currency !== "USD" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="pay-rate" className="text-[#16324F]">
                      {t("exchangeRateLabel", { currency })}
                    </Label>
                    <Input
                      id="pay-rate"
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

              {currency !== "USD" ? (
                <div className="rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5]/60 px-3 py-2 text-xs text-[#16324F]">
                  {(() => {
                    const numAmt = Number(amount)
                    const numRate = Number(exchangeRate)
                    const usdVal =
                      !Number.isNaN(numAmt) &&
                      numAmt > 0 &&
                      !Number.isNaN(numRate) &&
                      numRate > 0
                        ? numAmt / numRate
                        : 0
                    return (
                      <span>
                        {t("usdEquivalentLabel")}{" "}
                        <strong className="text-[#087E8B]">
                          {formatMoney(usdVal)} USD
                        </strong>
                      </span>
                    )
                  })()}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="pay-method" className="text-[#16324F]">
                  {t("methodLabel")}
                </Label>
                <select
                  id="pay-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as DjangoPaymentMethod)}
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                >
                  {PAYMENT_METHOD_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {t(`paymentMethods.${m}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-ref" className="text-[#16324F]">
                  {t("refLabel")}
                </Label>
                <Input
                  id="pay-ref"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder={t("refPlaceholder")}
                  className="h-9 border-[#E2E8F0] bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-notes" className="text-[#16324F]">
                  {t("notesLabel")}
                </Label>
                <Input
                  id="pay-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t("notesPlaceholder")}
                  className="h-9 border-[#E2E8F0] bg-white"
                />
              </div>

              {paymentFormError ? (
                <p
                  role="alert"
                  className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs text-[#16324F]"
                >
                  {paymentFormError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPaymentModalInvoice(null)}
                  className="border-[#E2E8F0] text-[#16324F]"
                >
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={paymentMutation.isPending}
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  {paymentMutation.isPending ? tCommon("saving") : t("savePayment")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
