import type { Messages } from "next-intl"

/*
 * Mock billing data, until billing exists in the API. Shaped like future API
 * responses: enums are translated at render, amounts are in euros.
 */

export const CURRENCY = "EUR"

export type PlanId = "STARTER" | "BUSINESS" | "ENTERPRISE"

type PlanFeatureKey = keyof Messages["billing"]["features"]

export type Plan = {
  id: PlanId
  /** `null` for a custom (quoted) price. */
  pricePerSeat: number | null
  /** Monthly AI credits each seat adds to the allowance, `null` if custom. */
  aiCreditsPerSeat: number | null
  features: PlanFeatureKey[]
}

export const PLANS: Plan[] = [
  {
    id: "STARTER",
    pricePerSeat: 19,
    aiCreditsPerSeat: 200,
    features: ["ticketing", "organizationKnowledge", "aiCredits200", "emailSupport"],
  },
  {
    id: "BUSINESS",
    pricePerSeat: 39,
    aiCreditsPerSeat: 1000,
    features: ["everythingInStarter", "departments", "aiCredits1000", "mcpAccess", "prioritySupport"],
  },
  {
    id: "ENTERPRISE",
    pricePerSeat: null,
    aiCreditsPerSeat: null,
    features: ["everythingInBusiness", "aiCreditsCustom", "customSla", "dedicatedManager"],
  },
]

export type SubscriptionStatus = "ACTIVE" | "PAST_DUE" | "CANCELED"

export const SUBSCRIPTION = {
  planId: "BUSINESS" as PlanId,
  status: "ACTIVE" as SubscriptionStatus,
  seats: 25,
  seatsUsed: 18,
  renewsOn: "2026-11-01",
}

export const AI_USAGE = {
  used: 19_420,
  /** seats × the plan's credits per seat */
  included: 25_000,
  resetsOn: "2026-11-01",
  /** Price of 1,000 credits beyond the allowance. */
  extraPricePer1000: 8,
}

export const PAYMENT_METHOD = {
  brand: "Visa",
  last4: "4242",
  expMonth: 8,
  expYear: 2028,
}

// Stands in for what the organization entered: not translated.
export const BILLING_DETAILS = {
  companyName: "Acme GmbH",
  email: "billing@acme.example",
  vatId: "DE123456789",
  address: ["Musterstraße 12", "10115 Berlin", "Germany"],
}

export type InvoiceStatus = "PAID" | "OPEN"

export type Invoice = {
  number: string
  issuedOn: string
  amount: number
  status: InvoiceStatus
}

export const INVOICES: Invoice[] = [
  { number: "ALV-2026-0010", issuedOn: "2026-10-01", amount: 975, status: "OPEN" },
  { number: "ALV-2026-0009", issuedOn: "2026-09-01", amount: 1031, status: "PAID" },
  { number: "ALV-2026-0008", issuedOn: "2026-08-01", amount: 975, status: "PAID" },
  { number: "ALV-2026-0007", issuedOn: "2026-07-01", amount: 897, status: "PAID" },
  { number: "ALV-2026-0006", issuedOn: "2026-06-01", amount: 897, status: "PAID" },
  { number: "ALV-2026-0005", issuedOn: "2026-05-01", amount: 819, status: "PAID" },
]
