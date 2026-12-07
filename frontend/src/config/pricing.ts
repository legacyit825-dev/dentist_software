import type { SubscriptionPlanId } from "@/types/saas"

export type BillingCycle = "monthly" | "annual"

export interface MarketingPricingPlan {
  id: SubscriptionPlanId
  nameKey: "starter" | "professional" | "enterprise"
  monthlyPlaceholderUsd: number
  annualMonthlyPlaceholderUsd: number
  recommended?: boolean
  staffLimitLabel: string
  workspaceLimitLabel: string
  ctaHref: string
}

export interface PricingComparisonRow {
  id: string
  starter: string | boolean
  professional: string | boolean
  enterprise: string | boolean
}

/**
 * Configurable placeholder subscription pricing.
 * Replace placeholder figures with finalized billing tiers prior to payment integration.
 */
export const PRICING_IS_PLACEHOLDER = true

export const MARKETING_PRICING_PLANS: MarketingPricingPlan[] = [
  {
    id: "starter",
    nameKey: "starter",
    monthlyPlaceholderUsd: 79,
    annualMonthlyPlaceholderUsd: 64,
    staffLimitLabel: "Up to 6 staff users",
    workspaceLimitLabel: "1 clinic workspace",
    ctaHref: "/register-clinic?plan=starter",
  },
  {
    id: "professional",
    nameKey: "professional",
    monthlyPlaceholderUsd: 169,
    annualMonthlyPlaceholderUsd: 139,
    recommended: true,
    staffLimitLabel: "Up to 25 staff users",
    workspaceLimitLabel: "1 clinic workspace",
    ctaHref: "/register-clinic?plan=professional",
  },
  {
    id: "enterprise",
    nameKey: "enterprise",
    monthlyPlaceholderUsd: 329,
    annualMonthlyPlaceholderUsd: 279,
    staffLimitLabel: "Up to 100 staff users",
    workspaceLimitLabel: "Multi-clinic support",
    ctaHref: "/register-clinic?plan=enterprise",
  },
]

export const PRICING_COMPARISON_ROWS: PricingComparisonRow[] = [
  {
    id: "patientProfiles",
    starter: true,
    professional: true,
    enterprise: true,
  },
  {
    id: "appointmentsQueue",
    starter: true,
    professional: true,
    enterprise: true,
  },
  {
    id: "dentalChart",
    starter: false,
    professional: true,
    enterprise: true,
  },
  {
    id: "treatmentPlansRx",
    starter: false,
    professional: true,
    enterprise: true,
  },
  {
    id: "billingInvoices",
    starter: true,
    professional: true,
    enterprise: true,
  },
  {
    id: "rolePermissions",
    starter: true,
    professional: true,
    enterprise: true,
  },
  {
    id: "multiLocation",
    starter: false,
    professional: false,
    enterprise: true,
  },
]
