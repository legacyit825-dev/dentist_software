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

export type PaymentCurrencyCode = "USD" | "BOB" | "NPR"

export interface PaymentCurrencyOption {
  code: PaymentCurrencyCode
  symbol: string
  defaultRatePerUsd: number
}

export const PAYMENT_CURRENCIES: PaymentCurrencyOption[] = [
  { code: "USD", symbol: "$", defaultRatePerUsd: 1 },
  { code: "BOB", symbol: "Bs", defaultRatePerUsd: 6.91 },
  { code: "NPR", symbol: "NPR", defaultRatePerUsd: 135 },
]

export function getCurrencyOption(
  code: PaymentCurrencyCode
): PaymentCurrencyOption {
  return (
    PAYMENT_CURRENCIES.find((item) => item.code === code) ??
    PAYMENT_CURRENCIES[0]
  )
}

export const PAYMENT_METHOD_OPTIONS: DjangoPaymentMethod[] = [
  "card",
  "cash",
  "bank_transfer",
  "mobile_wallet",
  "other",
]

export function formatMoney(
  raw: string | number | null | undefined,
  currencyCode: PaymentCurrencyCode = "USD"
): string {
  const num = typeof raw === "number" ? raw : Number(raw ?? 0)
  const safe = Number.isNaN(num) ? 0 : num
  if (currencyCode === "BOB") {
    return `Bs ${safe.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }
  if (currencyCode === "NPR") {
    return `NPR ${safe.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }
  return `$${safe.toFixed(2)}`
}

const CURRENCY_NOTE_RE =
  /\s*\[Currency:\s*(USD|BOB|NPR)\s+([0-9]+(?:\.[0-9]+)?)\s*@\s*([0-9]+(?:\.[0-9]+)?)\]\s*$/

const INVOICE_CURRENCY_NOTE_RE =
  /\s*\[InvoiceCurrency:\s*(USD|BOB|NPR)\s*@\s*([0-9]+(?:\.[0-9]+)?)\]\s*$/

export function encodePaymentCurrencyNote(
  userNotes: string,
  currencyCode: PaymentCurrencyCode,
  localAmount: number,
  ratePerUsd: number
): string | undefined {
  const cleaned = userNotes.trim()
  if (currencyCode === "USD") {
    return cleaned || undefined
  }
  const tag = `[Currency: ${currencyCode} ${localAmount.toFixed(2)} @ ${ratePerUsd.toFixed(4).replace(/\.?0+$/, "")}]`
  return cleaned ? `${cleaned} ${tag}` : tag
}

export function parsePaymentCurrencyNote(notes?: string | null): {
  currency: PaymentCurrencyCode
  localAmount: number
  ratePerUsd: number
  cleanNotes: string
} | null {
  if (!notes) return null
  const match = notes.match(CURRENCY_NOTE_RE)
  if (!match) return null
  const currency = match[1] as PaymentCurrencyCode
  const localAmount = Number(match[2])
  const ratePerUsd = Number(match[3])
  if (Number.isNaN(localAmount) || Number.isNaN(ratePerUsd)) return null
  return {
    currency,
    localAmount,
    ratePerUsd,
    cleanNotes: notes.replace(CURRENCY_NOTE_RE, "").trim(),
  }
}

export function encodeInvoiceCurrencyNote(
  userNotes: string,
  currencyCode: PaymentCurrencyCode,
  ratePerUsd: number
): string {
  const cleaned = userNotes.trim()
  if (currencyCode === "USD") {
    return cleaned
  }
  const tag = `[InvoiceCurrency: ${currencyCode} @ ${ratePerUsd.toFixed(4).replace(/\.?0+$/, "")}]`
  return cleaned ? `${cleaned} ${tag}` : tag
}

export function parseInvoiceCurrencyNote(notes?: string | null): {
  currency: PaymentCurrencyCode
  ratePerUsd: number
  cleanNotes: string
} | null {
  if (!notes) return null
  const match = notes.match(INVOICE_CURRENCY_NOTE_RE)
  if (!match) return null
  const currency = match[1] as PaymentCurrencyCode
  const ratePerUsd = Number(match[2])
  if (Number.isNaN(ratePerUsd) || ratePerUsd <= 0) return null
  return {
    currency,
    ratePerUsd,
    cleanNotes: notes.replace(INVOICE_CURRENCY_NOTE_RE, "").trim(),
  }
}

export function formatInvoiceMoney(
  usdRaw: string | number | null | undefined,
  currencyMeta: { currency: PaymentCurrencyCode; ratePerUsd: number } | null
): string {
  const usd = typeof usdRaw === "number" ? usdRaw : Number(usdRaw ?? 0)
  const safeUsd = Number.isNaN(usd) ? 0 : usd
  if (!currencyMeta || currencyMeta.currency === "USD") {
    return formatMoney(safeUsd)
  }
  return formatMoney(safeUsd * currencyMeta.ratePerUsd, currencyMeta.currency)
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
