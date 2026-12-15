import type {
  DjangoInvoiceDto,
  DjangoInvoiceStatus,
  DjangoPaymentMethod,
} from "@/services/clinicApiService"

export const INVOICE_STATUS_OPTIONS: DjangoInvoiceStatus[] = [
  "draft",
  "issued",
  "partially_paid",
  "paid",
  "overdue",
  "cancelled",
  "refunded",
]

export const PAYMENT_METHOD_OPTIONS: DjangoPaymentMethod[] = [
  "card",
  "cash",
  "bank_transfer",
  "mobile_wallet",
  "other",
]

export function formatMoney(raw: string | number | null | undefined): string {
  const num = typeof raw === "number" ? raw : Number(raw ?? 0)
  return Number.isNaN(num) ? "$0.00" : `$${num.toFixed(2)}`
}

export function isInvoiceClosed(status: string): boolean {
  return status === "cancelled" || status === "refunded"
}

export function canEditInvoice(invoice: DjangoInvoiceDto): boolean {
  return !isInvoiceClosed(invoice.status) && invoice.status !== "paid"
}

export function canCancelInvoice(invoice: DjangoInvoiceDto): boolean {
  return !isInvoiceClosed(invoice.status) && Number(invoice.paid_amount || 0) <= 0
}

export function getInvoiceBadgeVariant(
  status: string
): "default" | "secondary" | "outline" {
  if (status === "paid") return "default"
  if (status === "draft" || status === "cancelled" || status === "refunded") {
    return "secondary"
  }
  return "outline"
}
