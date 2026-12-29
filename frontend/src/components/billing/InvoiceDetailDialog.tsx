"use client"

import { useState } from "react"
import {
  Ban,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react"
import { useTranslations } from "next-intl"

import {
  canCancelInvoice,
  canEditInvoice,
  formatInvoiceMoney,
  formatMoney,
  getInvoiceBadgeVariant,
  isInvoiceClosed,
  parseInvoiceCurrencyNote,
  parsePaymentCurrencyNote,
} from "@/components/billing/billingHelpers"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type {
  DjangoInvoiceDto,
  DjangoPaymentDto,
} from "@/services/clinicApiService"

interface InvoiceDetailDialogProps {
  invoice: DjangoInvoiceDto | null
  clinicName: string
  patientName: string
  payments: DjangoPaymentDto[]
  canWriteBilling: boolean
  isBusy: boolean
  onClose: () => void
  onRecordPayment: (invoice: DjangoInvoiceDto) => void
  onEdit: (invoice: DjangoInvoiceDto) => void
  onIssue: (invoiceId: number) => Promise<void>
  onCancelInvoice: (invoiceId: number) => Promise<void>
  onVoidPayment: (paymentId: number) => Promise<void>
  onRefundPayment: (paymentId: number) => Promise<void>
}

export function InvoiceDetailDialog({
  invoice,
  clinicName,
  patientName,
  payments,
  canWriteBilling,
  isBusy,
  onClose,
  onRecordPayment,
  onEdit,
  onIssue,
  onCancelInvoice,
  onVoidPayment,
  onRefundPayment,
}: InvoiceDetailDialogProps) {
  const t = useTranslations("DashboardPages.billing")
  const tDetail = useTranslations("DashboardPages.billing.invoiceDetail")
  const [confirmState, setConfirmState] = useState<
    | { kind: "cancel-invoice"; id: number }
    | { kind: "void-payment"; id: number }
    | { kind: "refund-payment"; id: number }
    | null
  >(null)

  if (!invoice) return null

  const linkedPayments = payments.filter((p) => p.invoice === invoice.id)
  const balanceNum = Number(invoice.balance || 0)
  const statusLabel = t(`invoiceStatuses.${invoice.status}` as never) || invoice.status
  const invoiceCurrency = parseInvoiceCurrencyNote(invoice.notes)
  const cleanInvoiceNotes = invoiceCurrency
    ? invoiceCurrency.cleanNotes
    : invoice.notes

  return (
    <Dialog
      open={Boolean(invoice)}
      onOpenChange={(open) => {
        if (!open) {
          setConfirmState(null)
          onClose()
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto border border-[#E2E8F0] bg-white p-6 sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="font-mono text-lg font-semibold text-[#16324F]">
                {tDetail("title", { number: invoice.invoice_number })}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                {clinicName} · {patientName} · {tDetail("clinicStatement")}
              </DialogDescription>
            </div>
            <Badge variant={getInvoiceBadgeVariant(invoice.status)}>
              {statusLabel}
            </Badge>
          </div>
        </DialogHeader>

        <div className="mt-2 space-y-5">
          {/* Dates & Metadata */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-3">
            <div>
              <p className="text-[#64748B]">{t("issuedLabel", { date: "" }).trim()}</p>
              <p className="mt-0.5 font-semibold text-[#16324F]">
                {invoice.issued_on}
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">{t("dueLabel", { date: "" }).trim()}</p>
              <p className="mt-0.5 font-semibold text-[#16324F]">
                {invoice.due_on ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">{t("balanceLabel")}</p>
              <p className="mt-0.5 font-semibold text-[#087E8B]">
                {formatInvoiceMoney(invoice.balance, invoiceCurrency)}
                {invoiceCurrency ? (
                  <span className="ml-1 font-normal text-[#64748B]">
                    ({formatMoney(invoice.balance)} USD)
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
              {tDetail("itemsHeading")}
            </h3>
            {invoice.items.length === 0 ? (
              <p className="text-xs text-[#64748B]">{tDetail("noItems")}</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-[#64748B]">
                    <tr className="border-b border-[#E2E8F0]">
                      <th className="px-3 py-2 font-semibold">
                        {t("invoiceForm.descriptionLabel").replace(" *", "")}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {t("invoiceForm.qtyLabel")}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {t("invoiceForm.unitPriceLabel")}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {t("invoiceForm.lineTotalLabel")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {invoice.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2.5 font-medium text-[#16324F]">
                          {item.description}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#64748B]">
                          {item.quantity}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#64748B]">
                          {formatInvoiceMoney(item.unit_price, invoiceCurrency)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-[#16324F]">
                          {formatInvoiceMoney(item.line_total, invoiceCurrency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Totals Breakdown */}
          <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
            <div className="flex justify-between text-[#64748B]">
              <span>{t("subtotalLabel")}</span>
              <span>{formatInvoiceMoney(invoice.subtotal, invoiceCurrency)}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>{t("discountLabel")}</span>
              <span>-{formatInvoiceMoney(invoice.discount, invoiceCurrency)}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>{t("taxLabel")}</span>
              <span>+{formatInvoiceMoney(invoice.tax, invoiceCurrency)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E2E8F0] pt-1.5 font-semibold text-[#16324F]">
              <span>{t("totalLabel")}</span>
              <span>{formatInvoiceMoney(invoice.total, invoiceCurrency)}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>{t("paidLabel")}</span>
              <span>{formatInvoiceMoney(invoice.paid_amount, invoiceCurrency)}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-[#087E8B]">
              <span>{t("balanceLabel")}</span>
              <span>{formatInvoiceMoney(invoice.balance, invoiceCurrency)}</span>
            </div>
            {invoiceCurrency ? (
              <div className="flex justify-between border-t border-[#E2E8F0] pt-1 text-[11px] text-[#64748B]">
                <span>{t("usdEquivalentLabel")}</span>
                <span>
                  {formatMoney(invoice.total)} USD ({t("balanceLabel")}:{" "}
                  {formatMoney(invoice.balance)} USD)
                </span>
              </div>
            ) : null}
          </div>

          {cleanInvoiceNotes ? (
            <div className="space-y-1">
              <h3 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
                {tDetail("notesHeading")}
              </h3>
              <p className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#64748B]">
                {cleanInvoiceNotes}
              </p>
            </div>
          ) : null}

          {/* Linked Payments */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
              {tDetail("paymentsHeading")}
            </h3>
            {linkedPayments.length === 0 ? (
              <p className="text-xs text-[#64748B]">{tDetail("noPayments")}</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] px-3">
                {linkedPayments.map((payment) => {
                  const pMethodLabel =
                    t(`paymentMethods.${payment.method}` as never) ||
                    payment.method
                  const pStatusLabel =
                    t(`paymentStatuses.${payment.status}` as never) ||
                    payment.status
                  const isCompleted = payment.status === "completed"
                  const isVoidConfirm =
                    confirmState?.kind === "void-payment" &&
                    confirmState.id === payment.id
                  const isRefundConfirm =
                    confirmState?.kind === "refund-payment" &&
                    confirmState.id === payment.id

                  const currencyInfo = parsePaymentCurrencyNote(payment.notes)
                  return (
                    <div
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-[#16324F]">
                          {payment.receipt_number} ·{" "}
                          <span className="text-[#087E8B]">
                            {currencyInfo
                              ? `${formatMoney(
                                  currencyInfo.localAmount,
                                  currencyInfo.currency
                                )} (${formatMoney(payment.amount)} USD)`
                              : formatMoney(payment.amount)}
                          </span>
                        </p>
                        <p className="text-[#64748B]">
                          {pMethodLabel}
                          {payment.reference ? ` · ${payment.reference}` : ""} ·{" "}
                          {new Date(payment.paid_at).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">{pStatusLabel}</Badge>
                        {canWriteBilling && isCompleted ? (
                          isVoidConfirm ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isBusy}
                              onClick={async () => {
                                await onVoidPayment(payment.id)
                                setConfirmState(null)
                              }}
                              className="h-7 bg-[#16324F] px-2 text-[11px] text-white"
                            >
                              {t("confirmVoid")}
                            </Button>
                          ) : isRefundConfirm ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isBusy}
                              onClick={async () => {
                                await onRefundPayment(payment.id)
                                setConfirmState(null)
                              }}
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
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmState({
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
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmState({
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
          </div>

          {/* Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="h-8 border-[#E2E8F0] text-xs text-[#16324F]"
            >
              <Printer className="size-3.5 text-[#087E8B]" />
              <span>{t("printBtn")}</span>
            </Button>

            {canWriteBilling ? (
              <div className="flex flex-wrap items-center gap-2">
                {canEditInvoice(invoice) ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => {
                      onClose()
                      onEdit(invoice)
                    }}
                    className="h-8 border-[#E2E8F0] text-xs text-[#16324F]"
                  >
                    <Pencil className="size-3.5 text-[#087E8B]" />
                    <span>{t("editBtn")}</span>
                  </Button>
                ) : null}

                {invoice.status === "draft" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => void onIssue(invoice.id)}
                    className="h-8 border-[#087E8B]/40 text-xs text-[#087E8B] hover:bg-[#DFF5F5]"
                  >
                    <Send className="size-3.5" />
                    <span>{t("issueBtn")}</span>
                  </Button>
                ) : null}

                {canCancelInvoice(invoice) ? (
                  confirmState?.kind === "cancel-invoice" &&
                  confirmState.id === invoice.id ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isBusy}
                      onClick={async () => {
                        await onCancelInvoice(invoice.id)
                        setConfirmState(null)
                      }}
                      className="h-8 bg-[#16324F] px-3 text-xs text-white"
                    >
                      {t("confirmCancelInvoice")}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() =>
                        setConfirmState({
                          kind: "cancel-invoice",
                          id: invoice.id,
                        })
                      }
                      className="h-8 border-[#E2E8F0] text-xs text-[#64748B]"
                    >
                      <XCircle className="size-3.5" />
                      <span>{t("cancelInvoiceBtn")}</span>
                    </Button>
                  )
                ) : null}

                {!isInvoiceClosed(invoice.status) && balanceNum > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => {
                      onClose()
                      onRecordPayment(invoice)
                    }}
                    className="h-8 bg-[#087E8B] px-3 text-xs text-white hover:bg-[#087E8B]/90"
                  >
                    <Plus className="size-3.5" />
                    <span>{t("recordPaymentBtn")}</span>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
