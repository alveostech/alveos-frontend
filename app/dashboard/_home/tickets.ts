export type TicketPriority = "urgent" | "high" | "medium" | "low"
export type TicketStatus = "new" | "open" | "waiting" | "resolved"

export type Ticket = {
  id: number
  subject: string
  requester: string
  account: string
  /** e.g. "Enterprise" — omitted for accounts on a standard plan. */
  accountTier?: string
  unreadMessages?: number
  /** `null` when the triage model could not classify the ticket at all. */
  category: { label: string, confidence: number } | null
  priority: TicketPriority
  /** Minutes until the SLA deadline; negative means the deadline has passed. */
  slaMinutes: number
  status: TicketStatus
  /** Human label for the last update, e.g. "2 min" — a real feed would send a timestamp. */
  updatedLabel: string
  /** Set while the ticket has been routed here by triage and still needs a decision. */
  routingReason?: string
}

// Fixtures. There is no ticket endpoint in the SDK yet: replace this array with
// the real fetch once one exists — the `Ticket` type is what the queue renders,
// so keeping the mapping to this shape is all that changes here.
export const MOCK_TICKETS: Ticket[] = [
  {
    id: 48219,
    subject: "Intermittent timeouts on the payments endpoint",
    requester: "Dario Massi",
    account: "Kubico SRL",
    accountTier: "Enterprise",
    category: { label: "API integrations", confidence: 92 },
    priority: "high",
    slaMinutes: 188,
    status: "new",
    updatedLabel: "2 min",
    routingReason:
      "Category API integrations, this customer is already yours on #48207, queue load below threshold.",
  },
  {
    id: 48218,
    subject: "Credit note not received after the plan downgrade",
    requester: "Chiara Vitali",
    account: "Arvea Logistica",
    category: { label: "Billing", confidence: 89 },
    priority: "medium",
    slaMinutes: 430,
    status: "new",
    updatedLabel: "9 min",
    routingReason:
      "Category Billing, declared skill on your profile, customer language Italian.",
  },
  {
    id: 48216,
    subject: "The dashboard stays empty on the first login of the morning",
    requester: "Federico Lanza",
    account: "Nordovest Retail",
    category: { label: "Product bug", confidence: 58 },
    priority: "medium",
    slaMinutes: 505,
    status: "new",
    updatedLabel: "14 min",
    routingReason:
      "Uncertain classification, two possible categories: assigned by rotation. Correct the category if it is wrong — reassigning teaches the model.",
  },
  {
    id: 48213,
    subject: "Billing webhooks stopped after the plan renewal",
    requester: "Marta Ferrero",
    account: "Velca Group",
    unreadMessages: 3,
    category: { label: "Billing", confidence: 96 },
    priority: "urgent",
    slaMinutes: -18,
    status: "open",
    updatedLabel: "4 min",
  },
  {
    id: 48207,
    subject: "401 error on every API call in production",
    requester: "Dario Massi",
    account: "Kubico SRL",
    accountTier: "Enterprise",
    category: { label: "API integrations", confidence: 93 },
    priority: "urgent",
    slaMinutes: 23,
    status: "open",
    updatedLabel: "11 min",
  },
  {
    id: 48198,
    subject: "SSO login does not recognise the new purchasing users",
    requester: "Elena Guerra",
    account: "Nordovest Retail",
    category: { label: "Access and SSO", confidence: 88 },
    priority: "high",
    slaMinutes: 94,
    status: "open",
    updatedLabel: "38 min",
  },
  {
    id: 48190,
    subject: "CSV export truncated beyond 5,000 rows",
    requester: "Paolo Rinaldi",
    account: "Arvea Logistica",
    category: { label: "Product bug", confidence: 61 },
    priority: "high",
    slaMinutes: 152,
    status: "open",
    updatedLabel: "1 hour",
  },
  {
    id: 48176,
    subject: "Request for a second staging environment",
    requester: "Giulia Sarti",
    account: "Tremonti Consulting",
    category: { label: "Onboarding", confidence: 91 },
    priority: "medium",
    slaMinutes: 260,
    status: "waiting",
    updatedLabel: "3 hours",
  },
  {
    id: 48171,
    subject: "Two-factor reset for an offboarded administrator",
    requester: "Luca Bertoni",
    account: "Velca Group",
    category: null,
    priority: "low",
    slaMinutes: 318,
    status: "waiting",
    updatedLabel: "5 hours",
  },
  {
    id: 48150,
    subject: "Invoice PDF missing the VAT number",
    requester: "Sara Conti",
    account: "Tremonti Consulting",
    category: { label: "Billing", confidence: 94 },
    priority: "medium",
    slaMinutes: 1440,
    status: "resolved",
    updatedLabel: "Yesterday",
  },
  {
    id: 48141,
    subject: "Rate limit raised for the sandbox key",
    requester: "Marco Pini",
    account: "Kubico SRL",
    accountTier: "Enterprise",
    category: { label: "API integrations", confidence: 97 },
    priority: "low",
    slaMinutes: 2880,
    status: "resolved",
    updatedLabel: "Yesterday",
  },
]
