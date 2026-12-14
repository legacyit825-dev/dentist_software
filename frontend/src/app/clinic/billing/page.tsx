"use client"

import { useState, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CheckCircle2, CreditCard, Plus, Receipt, Wallet } from "lucide-react"

import { Counter } from "@/components/animations/Counter"
import { InteractiveCard } from "@/components/animations/InteractiveCard"
import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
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
  type DjangoInvoiceDto,
  type DjangoPaymentMethod,
} from "@/services/clinicApiService"

function formatMoney(raw: string | number): string {
  const num = typeof raw === "number" ? raw : Number(raw)
  return Number.isNaN(num) ? "$0.00" : `$${num.toFixed(2)}`
}

export default function ClinicBillingPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""
  const canWriteBilling = hasPermission(
    session?.activeRole,
    "billing:write",
    activeClinic
  )

  const [paymentModalInvoice, setPaymentModalInvoice] =
    useState<DjangoInvoiceDto | null>(null)
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState<DjangoPaymentMethod>("card")
  const [reference, setReference] = useState("")
  const [notes, setNotes] = useState("")
  const [formError, setFormError] = useState("")
  const [successReceipt, setSuccessReceipt] = useState("")

  const { data: invoices = [], isLoading: invoicesLoading } = useQuery({
    queryKey: ["clinic", clinicId, "invoices"],
    queryFn: () => clinicApiService.getInvoices(),
    enabled: Boolean(session && clinicId),
  })

  const { data: payments = [] } = useQuery({
    queryKey: ["clinic", clinicId, "payments"],
    queryFn: () => clinicApiService.getPayments(),
    enabled: Boolean(session && clinicId),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ["clinic", clinicId, "patients"],
    queryFn: () => clinicApiService.getPatients(),
    enabled: Boolean(session && clinicId),
  })

  const paymentMutation = useMutation({
    mutationFn: clinicApiService.createPayment,
    onSuccess: async (created) => {
      setSuccessReceipt(
        `Recorded receipt ${created.receipt_number} (${formatMoney(created.amount)}).`
      )
      setPaymentModalInvoice(null)
      setAmount("")
      setReference("")
      setNotes("")
      setFormError("")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["clinic", clinicId, "invoices"] }),
        queryClient.invalidateQueries({ queryKey: ["clinic", clinicId, "payments"] }),
        queryClient.invalidateQueries({ queryKey: ["clinic", clinicId, "dashboard-summary"] }),
      ])
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Failed to record payment.")
    },
  })

  const patientMap = new Map(
    patients.map((p) => [p.id, `${p.first_name} ${p.last_name}`.trim()])
  )

  const totalBilled = invoices.reduce((acc, inv) => acc + Number(inv.total || 0), 0)
  const totalPaid = invoices.reduce(
    (acc, inv) => acc + Number(inv.paid_amount || 0),
    0
  )
  const totalBalance = invoices.reduce(
    (acc, inv) => acc + Number(inv.balance || 0),
    0
  )

  function openPaymentModal(invoice: DjangoInvoiceDto) {
    setPaymentModalInvoice(invoice)
    setAmount(invoice.balance || invoice.total || "")
    setMethod("card")
    setReference("")
    setNotes("")
    setFormError("")
  }

  async function handleRecordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!paymentModalInvoice || paymentMutation.isPending) return
    const numeric = Number(amount)
    if (!amount.trim() || Number.isNaN(numeric) || numeric <= 0) {
      setFormError("Please enter a valid payment amount greater than 0.")
      return
    }
    setFormError("")
    await paymentMutation.mutateAsync({
      invoice: paymentModalInvoice.id,
      amount: numeric.toFixed(2),
      method,
      reference: reference.trim() || undefined,
      notes: notes.trim() || undefined,
    })
  }

  return (
    <ProtectedRouteGuard requiredPermission="billing:read" requireClinicSelection>
      <DashboardShell
        title="Billing & Invoices"
        subtitle={`Live invoices and payments for ${activeClinic?.name ?? "Clinic"}`}
      >
        <div className="space-y-6">
          {successReceipt ? (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-[#087E8B]/30 bg-[#DFF5F5] px-4 py-3 text-xs font-medium text-[#16324F]"
            >
              <SuccessCheckmark />
              <span>{successReceipt}</span>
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
                    <p className="text-xs font-medium text-[#64748B]">Total Billed</p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      <Counter value={totalBilled} prefix="$" decimals={2} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {invoices.length} invoice{invoices.length === 1 ? "" : "s"}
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
                    <p className="text-xs font-medium text-[#64748B]">Collected</p>
                    <p className="mt-1 text-2xl font-semibold text-[#087E8B]">
                      <Counter value={totalPaid} prefix="$" decimals={2} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {payments.length} payment receipt{payments.length === 1 ? "" : "s"}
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
                      Outstanding Balance
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#16324F]">
                      <Counter value={totalBalance} prefix="$" decimals={2} immediate />
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Across active clinic invoices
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
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <Receipt className="size-4 text-[#087E8B]" />
                <span>Clinic Invoices ({invoices.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {invoicesLoading ? (
                <p className="text-sm text-[#64748B]">Loading invoices...</p>
              ) : invoices.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No invoices recorded for this clinic yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {invoices.map((invoice) => {
                    const patientName =
                      patientMap.get(invoice.patient) ?? `Patient #${invoice.patient}`
                    const balanceNum = Number(invoice.balance || 0)
                    return (
                      <div
                        key={invoice.id}
                        className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-[#16324F]">
                              {invoice.invoice_number}
                            </span>
                            <Badge variant="outline">{invoice.status}</Badge>
                            <span className="text-xs text-[#64748B]">
                              Issued {invoice.issued_on}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-[#16324F]">
                            {patientName}
                          </p>
                          {invoice.items.length > 0 ? (
                            <p className="text-xs text-[#64748B]">
                              {invoice.items
                                .map((it) => `${it.description} (${formatMoney(it.line_total)})`)
                                .join(" · ")}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-right text-xs">
                            <p className="font-semibold text-[#16324F]">
                              Total: {formatMoney(invoice.total)}
                            </p>
                            <p className="text-[#64748B]">
                              Paid: {formatMoney(invoice.paid_amount)} · Balance:{" "}
                              <span className="font-medium text-[#087E8B]">
                                {formatMoney(invoice.balance)}
                              </span>
                            </p>
                          </div>

                          {canWriteBilling && balanceNum > 0 ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => openPaymentModal(invoice)}
                              className="h-8 bg-[#087E8B] px-3 text-xs text-white hover:bg-[#087E8B]/90"
                            >
                              <Plus className="size-3.5" />
                              <span>Record Payment</span>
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
            <CardHeader className="px-6 pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <CreditCard className="size-4 text-[#087E8B]" />
                <span>Payment Receipts ({payments.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {payments.length === 0 ? (
                <p className="text-sm text-[#64748B]">No payments logged yet.</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-[#16324F]">
                          {payment.receipt_number}
                        </p>
                        <p className="text-[#64748B]">
                          Method: {payment.method}
                          {payment.reference ? ` · Ref: ${payment.reference}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{payment.status}</Badge>
                        <span className="font-semibold text-[#087E8B]">
                          {formatMoney(payment.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Dialog
          open={Boolean(paymentModalInvoice)}
          onOpenChange={(open) => !open && setPaymentModalInvoice(null)}
        >
          <DialogContent className="border border-[#E2E8F0] bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Record Invoice Payment
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Invoice {paymentModalInvoice?.invoice_number} · Balance due{" "}
                {paymentModalInvoice
                  ? formatMoney(paymentModalInvoice.balance)
                  : ""}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="pay-amount" className="text-[#16324F]">
                  Amount (USD)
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

              <div className="space-y-1.5">
                <Label htmlFor="pay-method" className="text-[#16324F]">
                  Payment Method
                </Label>
                <select
                  id="pay-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as DjangoPaymentMethod)}
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F] outline-none focus-visible:border-[#087E8B]"
                >
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="insurance">Insurance</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-ref" className="text-[#16324F]">
                  Reference (Optional)
                </Label>
                <Input
                  id="pay-ref"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Receipt / Transaction ID"
                  className="h-9 border-[#E2E8F0] bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-notes" className="text-[#16324F]">
                  Notes (Optional)
                </Label>
                <Input
                  id="pay-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Front-desk settlement note"
                  className="h-9 border-[#E2E8F0] bg-white"
                />
              </div>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs text-[#16324F]"
                >
                  {formError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPaymentModalInvoice(null)}
                  className="border-[#E2E8F0] text-[#16324F]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={paymentMutation.isPending}
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  {paymentMutation.isPending ? "Saving..." : "Save Payment"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
